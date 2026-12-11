// Vercel Serverless Function: POST /api/notify-admin
//
// Sends a high-priority FCM push (rings like an alarm, even when the admin app is closed / phone locked)
// to every phone saved in the Firestore collection `admin_devices`.
//
// Body (JSON):
//   { "type": "order" | "reservation", "id": "<Firestore document id>" }   <- called by the customer app
//   { "type": "test", "idToken": "<admin Firebase ID token>" }             <- called by the admin app "Send test push"
//
// Safety: the notification text is built here from the real Firestore document (never from the request),
// the document must be new and still waiting, and each document can only notify once.
//
// Needs the Vercel env var FIREBASE_SERVICE_ACCOUNT_JSON (see APK_SETUP_STEPS.md).

const admin = require('firebase-admin');

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'kavyafamilyrestaurantpatna@gmail.com').toLowerCase();
const MAX_AGE_MS = 15 * 60 * 1000;           // only brand-new orders / reservations can trigger an alarm
const CHANNEL_ID = 'kavya_urgent_alarm';     // created inside the Android app (admin.html)

function getApp() {
    if (admin.apps.length) return admin.app();
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not set');
    const sa = JSON.parse(raw);
    if (sa.private_key) sa.private_key = sa.private_key.replace(/\\n/g, '\n');   // survives double-escaped newlines
    return admin.initializeApp({ credential: admin.credential.cert(sa) });
}

const s = (v, max) => String(v == null ? '' : v).slice(0, max);

function buildMessage(type, d) {
    if (type === 'order') {
        const where = d.orderType === 'Dine-in' ? `Table ${s(d.tableNumber, 6)}`
                    : d.orderType === 'Pickup' ? 'Self-Pickup' : 'Home Delivery';
        const count = Array.isArray(d.items) ? d.items.reduce((n, i) => n + (Number(i.quantity) || 0), 0) : 0;
        return {
            title: `🔔 NEW ORDER  ₹${Number(d.totalAmount) || 0}`,
            body: `${s(d.customer, 40) || 'Customer'} • ${where} • ${count} item${count === 1 ? '' : 's'} • ${s(d.paymentMethod, 6)}`,
            data: { type: 'order', orderId: s(d.orderId, 20) }
        };
    }
    return {
        title: '🍽️ NEW TABLE RESERVATION',
        body: `${s(d.customer, 40) || 'Customer'} • ${Number(d.guests) || '?'} guests • ${s(d.time, 8)}`,
        data: { type: 'reservation', reservationId: s(d.reservationId, 20) }
    };
}

async function sendToAdmins(db, msg) {
    const snap = await db.collection('admin_devices').get();
    const tokens = snap.docs.map((x) => x.data().token).filter(Boolean);
    if (!tokens.length) return { sent: 0, devices: 0 };

    const res = await admin.messaging().sendEachForMulticast({
        tokens,
        notification: { title: msg.title, body: msg.body },
        data: msg.data,
        android: {
            priority: 'high',                       // wakes the phone immediately
            ttl: 10 * 60 * 1000,                    // drop it if the phone stays offline for 10 minutes
            notification: {
                channelId: CHANNEL_ID,
                sound: 'alarm',                     // res/raw/alarm.wav inside the APK
                priority: 'max',
                visibility: 'public',
                defaultVibrateTimings: false,
                vibrateTimingsMillis: [0, 700, 300, 700, 300, 700],
                tag: msg.data.orderId || msg.data.reservationId || 'kavya'
            }
        }
    });

    // forget phones that uninstalled the app / logged out
    const dead = [];
    res.responses.forEach((r, i) => {
        const code = r.error && r.error.code;
        if (code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-registration-token') dead.push(tokens[i]);
    });
    await Promise.all(dead.map((t) => db.collection('admin_devices').doc(t).delete().catch(() => {})));
    return { sent: res.successCount, failed: res.failureCount, devices: tokens.length };
}

module.exports = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });

    try {
        const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
        const type = body.type;
        getApp();
        const db = admin.firestore();

        // ----- admin "Send test push" button -----
        if (type === 'test') {
            const decoded = await admin.auth().verifyIdToken(String(body.idToken || ''));
            if (String(decoded.email || '').toLowerCase() !== ADMIN_EMAIL) return res.status(403).json({ ok: false, error: 'Not the admin account' });
            const r = await sendToAdmins(db, { title: '🔔 TEST ALARM', body: 'If you hear this, background alarms work.', data: { type: 'test' } });
            return res.status(200).json({ ok: true, ...r });
        }

        // ----- real order / reservation -----
        if (type !== 'order' && type !== 'reservation') return res.status(400).json({ ok: false, error: 'bad type' });
        const id = String(body.id || '');
        if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return res.status(400).json({ ok: false, error: 'bad id' });

        const ref = db.collection(type === 'order' ? 'orders' : 'reservations').doc(id);
        const wanted = type === 'order' ? 'Preparing' : 'Pending';
        const verdict = await db.runTransaction(async (tx) => {
            const snap = await tx.get(ref);
            if (!snap.exists) return { ok: false, why: 'not-found' };
            const d = snap.data();
            if (d.adminNotified) return { ok: false, why: 'already-notified' };
            if (d.status !== wanted) return { ok: false, why: 'not-new' };
            const ts = d.timestamp && d.timestamp.toMillis ? d.timestamp.toMillis() : Date.now();
            if (Date.now() - ts > MAX_AGE_MS) return { ok: false, why: 'too-old' };
            tx.update(ref, { adminNotified: true });         // claim it so retries / double taps never ring twice
            return { ok: true, data: d };
        });
        if (!verdict.ok) return res.status(200).json({ ok: true, skipped: verdict.why });

        const r = await sendToAdmins(db, buildMessage(type, verdict.data));
        return res.status(200).json({ ok: true, ...r });
    } catch (e) {
        console.error('notify-admin failed:', e && e.message);
        return res.status(500).json({ ok: false, error: 'notify failed' });
    }
};
