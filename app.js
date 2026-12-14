/* ==========================================================
   APP.JS - Enterprise State Management, Cart & Firebase Engine
   (With QR Table Scanner / Dine-in Mode)
   ========================================================== */

// 🛡️ FAILSAFE UI OBJECT (Crash Guard)
if (typeof window.UI === 'undefined') {
    window.UI = {
        showToast: (msg) => alert(msg),
        toggleBookmark: (el) => el.classList.toggle('bookmarked'),
        openPopup: (id) => {
            const el = document.getElementById(id);
            if(el) { el.style.display = 'flex'; setTimeout(() => el.classList.add('open'), 10); }
        },
        closePopup: (id) => {
            const el = document.getElementById(id);
            if(el) { el.classList.remove('open'); setTimeout(() => el.style.display = 'none', 300); }
        }
    };
}

// Global shortcuts used by onclick="" in index.html
window.showToast = window.showToast || function(msg, type) { if (window.UI && UI.showToast) UI.showToast(msg, type); };
window.openPopup = window.openPopup || function(id) { if (window.UI && UI.openPopup) UI.openPopup(id); };
window.closePopup = window.closePopup || function(id) { if (window.UI && UI.closePopup) UI.closePopup(id); };

// Global Error Catcher to prevent blank screens
window.onerror = function(msg, url, line) {
    console.error("App Error:", msg, "at line", line);
    if(typeof UI !== 'undefined' && UI.showToast) UI.showToast("System syncing... Please wait.", "error");
    return true; 
};

// 🔤 Small helpers
function esc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}
function toast(msg, type) { if (typeof UI !== 'undefined' && UI.showToast) UI.showToast(msg, type); }

// 🌶️ SPICE LEVELS: stored values stay Mild / Medium / Fire (the Admin Panel reads these).
// Only the label and emoji the customer sees changed.
const SPICE_LEVELS = [
    { value: 'Mild',   label: 'Mild',        emoji: '🟢' },
    { value: 'Medium', label: 'Medium',      emoji: '🟡' },
    { value: 'Fire',   label: 'Extra Spicy', emoji: '🔴' }
];
function spiceLabel(value) {
    const s = SPICE_LEVELS.find(x => x.value === value);
    return s ? `${s.emoji} ${s.label}` : value;
}

// 🖼️ DISH PHOTOS: images/<dish id>.jpg unless the dish has its own img.
// If the file is missing, a clean placeholder with the dish name is shown (never a wrong photo).
const IMAGE_FOLDER = (typeof window.IMAGE_FOLDER === 'string') ? window.IMAGE_FOLDER : 'images/';
const IMAGE_EXT = (typeof window.IMAGE_EXT === 'string') ? window.IMAGE_EXT : '.jpg';
function dishImage(item) { return item.img ? item.img : `${IMAGE_FOLDER}${item.id}${IMAGE_EXT}`; }

const CAT_EMOJI = { All: '🍽️', Biryani: '🍛', Rolls: '🌯', Chinese: '🍜', Starters: '🍢', Chicken: '🍗', Kebab: '🍖', Veg: '🧀', 'Veg Curry': '🍄', Dal: '🥣', RotiRice: '🫓' };
function dishEmoji(item) {
    const n = (item.name || '').toLowerCase();
    if (/paneer/.test(n)) return '🧀';
    if (/mushroom/.test(n)) return '🍄';
    if (/biryani|rice|pulav/.test(n)) return '🍛';
    if (/naan|roti|paratha|kulcha/.test(n)) return '🫓';
    if (/roll/.test(n)) return '🌯';
    if (/chowmein/.test(n)) return '🍜';
    if (/dal/.test(n)) return '🥣';
    if (/chicken|lollypop|kabab|tikka|tandoori/.test(n)) return '🍗';
    return CAT_EMOJI[item.category] || '🍽️';
}
window.dishImgFail = function (img) {
    try {
        img.onerror = null;
        const ph = document.createElement('div');
        ph.className = 'z-img-ph';
        ph.innerHTML = `<span class="e">${esc(img.getAttribute('data-emoji') || '🍽️')}</span><b>${esc(img.getAttribute('data-name') || '')}</b><small>Photo coming soon</small>`;
        img.replaceWith(ph);
    } catch (e) {}
};

// 🪑 QR TABLE SCANNER ENGINE
// Reads ?table=5 from the URL (e.g. https://yoursite.com/?table=5).
// The table number is also kept in sessionStorage, so a page refresh or
// navigation inside the app does not lose it. Scanning another table's
// QR code simply overrides it. No ?table= and nothing stored = normal Delivery app.
const TableMode = (function () {
    const STORE_KEY = 'kavya_table_number';

    // Only allow short, safe values (digits/letters/dash), e.g. "5", "12", "A3"
    function sanitize(value) {
        if (value === null || value === undefined) return null;
        const v = String(value).trim();
        return /^[A-Za-z0-9-]{1,8}$/.test(v) ? v : null;
    }

    let number = null;

    try {
        const fromUrl = sanitize(new URLSearchParams(window.location.search).get('table'));
        if (fromUrl) {
            number = fromUrl;
            try { sessionStorage.setItem(STORE_KEY, fromUrl); } catch (e) {}
        } else {
            number = sanitize(sessionStorage.getItem(STORE_KEY));
        }
    } catch (e) {
        console.error("Table QR parse error:", e);
    }

    return {
        number: number,          // string, e.g. "5"
        active: !!number,
        // Value saved to the database: a real Number for "5", text for labels like "A3"
        dbValue: function () {
            if (!this.active) return null;
            return /^\d+$/.test(this.number) ? parseInt(this.number, 10) : this.number;
        },
        clear: function () {
            try { sessionStorage.removeItem(STORE_KEY); } catch (e) {}
            this.number = null;
            this.active = false;
        }
    };
})();
window.TableMode = TableMode;

// 🎨 STYLES FOR THE NEW FEATURES (injected once so this file works on its own)
(function injectKavyaStyles() {
    if (document.getElementById('kavya-extra-style')) return;
    const s = document.createElement('style');
    s.id = 'kavya-extra-style';
    s.textContent = `
        /* photo placeholder (shown only when a dish photo file is missing) */
        .z-img-ph { width:100%; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; padding:20px; text-align:center; background:radial-gradient(circle at 30% 20%, #2b2412, #0b0b0b 70%); }
        .z-img-ph .e { font-size:56px; filter:drop-shadow(0 6px 12px rgba(0,0,0,.6)); }
        .z-img-ph b { font-size:15px; color:#fff; font-weight:700; }
        .z-img-ph small { font-size:10px; letter-spacing:2px; text-transform:uppercase; color:#8c7a33; }
        /* category emoji icons */
        .z-cat-emoji { width:100%; height:100%; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:32px; background:radial-gradient(circle at 30% 25%, #2a2a2a, #121212); border:3px solid #222; }
        .z-cat-item.active .z-cat-emoji { border-color:var(--z-neon); box-shadow:0 0 15px rgba(0,229,255,.4); }
        /* food card polish */
        .z-food-img-box::after { content:''; position:absolute; left:0; right:0; bottom:0; height:45%; background:linear-gradient(to top, rgba(18,18,18,.95), transparent); pointer-events:none; }
        .z-food-img-box::before { content:''; position:absolute; left:0; top:0; bottom:0; width:4px; z-index:2; background:var(--z-green); }
        .z-food-card.is-nonveg .z-food-img-box::before { background:var(--z-red); }
        .z-bookmark-btn { z-index:3; }
        .z-food-card.sold .z-food-img-box img, .z-food-card.sold .z-img-ph { filter:grayscale(1) brightness(.45); }
        .z-sold-tag { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%) rotate(-8deg); z-index:3; background:rgba(0,0,0,.75); border:2px solid #888; color:#ddd; padding:8px 22px; border-radius:8px; font-weight:900; letter-spacing:3px; font-size:16px; }
        .z-sold-btn { background:#1a1a1a !important; border-color:#333 !important; color:#666 !important; box-shadow:none !important; cursor:not-allowed; }
        .z-menu-feed.z-no-anim .z-food-card { animation:none !important; opacity:1 !important; }
        .z-add-btn { position:relative; overflow:hidden; transition:transform .15s; }
        .z-add-btn:active { transform:scale(.93); }
        .z-add-btn::after { content:''; position:absolute; top:0; left:-120%; width:60%; height:100%; background:linear-gradient(100deg, transparent, rgba(255,255,255,.35), transparent); animation:kvShimmer 3.5s infinite; }
        @keyframes kvShimmer { 0%,60% { left:-120%; } 100% { left:220%; } }
        .z-qty-box { min-width:100px; width:auto !important; padding:4px 10px !important; white-space:nowrap; }
        .z-pop { animation:kvPop .45s cubic-bezier(.175,.885,.32,1.275); }
        @keyframes kvPop { 0% { transform:scale(.7); } 100% { transform:scale(1); } }
        .z-cart-bump { animation:kvBump .5s; }
        @keyframes kvBump { 0%,100% { transform:scale(1); } 40% { transform:scale(1.35) rotate(-8deg); } }
        /* spice + size buttons */
        .z-spice-btn { cursor:pointer; text-align:center; padding:14px 8px; border-radius:14px; font-weight:800; font-size:14px; background:#1a1a1a; color:#999; border:1px solid #333; transition:all .25s; flex:1; }
        .z-spice-btn[data-spice="Mild"].active { background:rgba(46,204,113,.15); border-color:#2ecc71; color:#2ecc71; box-shadow:0 8px 20px rgba(46,204,113,.3); transform:translateY(-4px); }
        .z-spice-btn[data-spice="Medium"].active { background:rgba(241,196,15,.15); border-color:#f1c40f; color:#f1c40f; box-shadow:0 8px 20px rgba(241,196,15,.3); transform:translateY(-4px); }
        .z-spice-btn[data-spice="Fire"].active { background:rgba(226,55,68,.18); border-color:#e23744; color:#ff5a67; box-shadow:0 8px 20px rgba(226,55,68,.4); transform:translateY(-4px); }
        .z-spice-btn[data-size].active { background:rgba(212,175,55,.18); border-color:var(--z-gold); color:var(--z-gold); box-shadow:0 8px 20px rgba(212,175,55,.3); transform:translateY(-4px); }
        /* sticky mini cart */
        #mini-cart { position:fixed; left:12px; right:12px; bottom:78px; z-index:998; display:none; align-items:center; justify-content:space-between; padding:12px 18px; border-radius:16px; background:linear-gradient(135deg, var(--z-gold), #ffb300); color:#000; font-weight:900; box-shadow:0 10px 30px rgba(212,175,55,.45); cursor:pointer; }
        #mini-cart small { display:block; font-size:12px; font-weight:700; opacity:.8; }
        #mini-cart.show { display:flex; animation:kvPop .35s; }
        body.page-open #mini-cart { display:none !important; }
        body.has-minicart #active-order-banner { bottom:146px !important; }
        /* closed bar */
        .z-closed-bar { background:#b71c1c; color:#fff; text-align:center; padding:10px 14px; font-weight:800; font-size:13px; }
        /* tracking */
        .z-track-bar { height:6px; background:#222; border-radius:6px; overflow:hidden; margin:14px 0 4px; }
        .z-track-bar i { display:block; height:100%; background:linear-gradient(90deg, var(--z-gold), var(--z-neon)); transition:width .8s cubic-bezier(.16,1,.3,1); }
        /* table mode */
        body.table-mode .z-loc-box { display:none !important; }
    `;
    document.head.appendChild(s);
})();

// Hides delivery/map sections and shows a "Table X" chip when in table mode
function applyTableMode() {
    if (!TableMode.active) return;

    document.body.classList.add('table-mode');

    // Hide any delivery address / map / location blocks that exist in your HTML.
    // Add `class="delivery-only"` (or data-delivery-only) to any other section you want hidden.
    if (!document.getElementById('table-mode-style')) {
        const style = document.createElement('style');
        style.id = 'table-mode-style';
        style.textContent = `
            body.table-mode .delivery-only,
            body.table-mode [data-delivery-only],
            body.table-mode #delivery-address-section,
            body.table-mode #address-section,
            body.table-mode #map-section,
            body.table-mode #location-section,
            body.table-mode #gps-status-badge { display: none !important; }
        `;
        document.head.appendChild(style);
    }

    // Small floating chip so the customer always sees which table they are at
    // (z-index is above the sticky header so it is never hidden)
    if (!document.getElementById('table-mode-chip')) {
        const chip = document.createElement('div');
        chip.id = 'table-mode-chip';
        chip.style.cssText = 'position:fixed; top:10px; left:50%; transform:translateX(-50%); background:#d4af37; color:#000; padding:6px 16px; border-radius:50px; font-weight:900; font-size:12px; z-index:1001; box-shadow:0 4px 14px rgba(0,0,0,0.4); pointer-events:none;';
        chip.innerHTML = `<i class="fa-solid fa-chair"></i> Table ${esc(TableMode.number)}`;
        document.body.appendChild(chip);
    }
}

// 🏪 LIVE STORE SETTINGS (from the Admin Panel -> Settings). Falls back to the old fixed values.
const StoreSettings = { isOpen: true, closedMessage: '', gstRate: null, deliveryFee: null, freeDeliveryThreshold: null, soldOut: [] };
function cfgDefault(key, fallback) {
    return (typeof APP_CONFIG !== 'undefined' && APP_CONFIG[key] !== undefined) ? APP_CONFIG[key] : fallback;
}
function gstRate() { return StoreSettings.gstRate !== null ? StoreSettings.gstRate : cfgDefault('gst_rate', 0.05); }
function deliveryFee() { return StoreSettings.deliveryFee !== null ? StoreSettings.deliveryFee : cfgDefault('delivery_fee', 30); }
function freeDeliveryAbove() { return StoreSettings.freeDeliveryThreshold !== null ? StoreSettings.freeDeliveryThreshold : cfgDefault('free_delivery_threshold', 199); }
function isSoldOut(id) { return (StoreSettings.soldOut || []).indexOf(id) > -1; }

function renderStoreStatus() {
    const home = document.getElementById('home-page');
    if (!home) return;
    let bar = document.getElementById('closed-bar');
    if (StoreSettings.isOpen === false) {
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'closed-bar';
            bar.className = 'z-closed-bar';
            home.insertBefore(bar, home.firstChild);
        }
        bar.innerHTML = `<i class="fa-solid fa-moon"></i> ${esc(StoreSettings.closedMessage || 'We are closed right now. You can browse the menu, but ordering is paused.')}`;
    } else if (bar) {
        bar.remove();
    }
}

function applyStoreSettings(data) {
    StoreSettings.isOpen = data.isOpen !== false;
    StoreSettings.closedMessage = typeof data.closedMessage === 'string' ? data.closedMessage : '';
    StoreSettings.gstRate = (typeof data.gstRate === 'number') ? data.gstRate : null;
    StoreSettings.deliveryFee = (typeof data.deliveryFee === 'number') ? data.deliveryFee : null;
    StoreSettings.freeDeliveryThreshold = (typeof data.freeDeliveryThreshold === 'number') ? data.freeDeliveryThreshold : null;
    StoreSettings.soldOut = Array.isArray(data.soldOut) ? data.soldOut : [];
    renderStoreStatus();
    try { if (typeof menuItems !== 'undefined') renderMenu({ animate: false }); } catch (e) {}
    const cartPage = document.getElementById('cart-page');
    if (cartPage && cartPage.classList.contains('open')) { try { renderCartSheet(); } catch (e) {} }
    try { updateCartBadge(); } catch (e) {}
}

// 🔥 FIREBASE ENTERPRISE ENGINE
let db = null;
const firebaseConfig = {
    apiKey: "AIzaSyBsP14Fn5iyr_y8KVODcBPxFxPyrSyzAzQ",
    authDomain: "kavya-rsturant.firebaseapp.com",
    projectId: "kavya-rsturant",
    storageBucket: "kavya-rsturant.firebasestorage.app",
    messagingSenderId: "828437773467",
    appId: "1:828437773467:web:914fc4b67de7b96d55da3e"
};

async function initFirebase() {
    try {
        const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js");
        const fs = await import("https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js");
        const app = initializeApp(firebaseConfig);
        window.db = fs.getFirestore(app);
        window.fbAddDoc = fs.addDoc;
        window.fbCollection = fs.collection;
        window.fbServerTimestamp = fs.serverTimestamp;
        window.fbQuery = fs.query;
        window.fbWhere = fs.where;
        window.fbOnSnapshot = fs.onSnapshot;
        window.fbDoc = fs.doc;
        window.fbSetDoc = fs.setDoc;
        window.fbUpdateDoc = fs.updateDoc;
        console.log("🔥 Firebase DB Connected Successfully!");
        // Live settings from the Admin Panel (sold-out dishes, open/closed, GST, delivery fee)
        try {
            window.fbOnSnapshot(window.fbDoc(window.db, 'settings', 'store'), (snap) => {
                applyStoreSettings(snap.exists() ? snap.data() : {});
            }, () => {});
        } catch (e) { console.error("Settings listener error:", e); }
        // Resume live reservation status if one is pending
        try { watchReservation(); } catch (e) {}
        // Clear finished / old orders from the live banner and credit coins once Delivered
        try { watchActiveOrderSilently(); } catch (e) {}
    } catch (e) {
        console.error("Firebase Engine Error:", e);
    }
}
initFirebase();

// 👑 AUTHENTICATION MANAGER
class AuthManager {
    constructor() {
        this.user = localStorage.getItem('kavya_user_name') || null;
        this.phone = localStorage.getItem('kavya_user_phone') || null;
        const savedCoins = parseInt(localStorage.getItem('kavya_coins'), 10);
        this.coins = Number.isFinite(savedCoins) && savedCoins >= 0 ? savedCoins : 50;
        this.profilePic = localStorage.getItem('kavya_profile_pic') || "https://ui-avatars.com/api/?name=VIP&background=d4af37&color=000";
    }

    login(name, phone) {
        if (!name.trim() || phone.length !== 10) {
            if(typeof UI !== 'undefined' && UI.showToast) {
                UI.showToast("Please enter a valid Name & 10-digit Mobile number.", "error");
            } else {
                alert("Please enter a valid Name & 10-digit Mobile number.");
            }
            return false;
        }
        this.user = name;
        this.phone = phone;
        localStorage.setItem('kavya_user_name', name);
        localStorage.setItem('kavya_user_phone', phone);
        if (!localStorage.getItem('kavya_coins')) {
            localStorage.setItem('kavya_coins', 50);
        }
        
        if(typeof UI !== 'undefined' && UI.showToast) {
            UI.showToast(`Welcome to Kavya VIP, ${name}!`);
        }
        setTimeout(() => location.reload(), 1000);
        return true;
    }

    logout() {
        localStorage.clear();
        location.reload();
    }

    earnCoins(amount) {
        this.coins += amount;
        localStorage.setItem('kavya_coins', this.coins);
        return this.coins;
    }

    deductCoins(amount) {
        if (this.coins >= amount) {
            this.coins -= amount;
            localStorage.setItem('kavya_coins', this.coins);
            return true;
        }
        return false;
    }
}

// 🛒 ADVANCED CART ENGINE
class CartEngine {
    constructor() {
        try { this.items = JSON.parse(localStorage.getItem('kavya_cart') || '[]'); } catch (e) { this.items = []; }
        if (!Array.isArray(this.items)) this.items = [];
        this.revalidate();
        this.address = localStorage.getItem('kavya_address') || "";
        this.gpsLink = localStorage.getItem('kavya_gps') || "";
    }

    addItem(menuItem, variantSize, exactPrice, spiceLevel) {
        try {
            const existingIdx = this.items.findIndex(i => i.id === menuItem.id && i.variant === variantSize && i.spice === (spiceLevel || 'None'));
            if (existingIdx > -1) {
                this.items[existingIdx].quantity += 1;
            } else {
                this.items.push({ 
                    ...menuItem, 
                    quantity: 1, 
                    variant: variantSize, 
                    price: exactPrice, 
                    spice: spiceLevel || 'None' 
                });
            }
            this.saveState();
        } catch(e) { console.error("Add Item Error:", e); }
    }

    updateQty(itemId, variant, spice, amount) {
        try {
            const idx = this.items.findIndex(i => i.id === itemId && i.variant === variant && i.spice === spice);
            if (idx > -1) {
                this.items[idx].quantity += amount;
                if (this.items[idx].quantity <= 0) this.items.splice(idx, 1);
                this.saveState();
            }
        } catch(e) { console.error("Update Qty Error:", e); }
    }

    // Re-prices the saved cart from the live menu, so an old Half/Full price (or a removed dish) never reaches the bill
    revalidate() {
        if (typeof menuItems === 'undefined') return;
        const fixed = [];
        this.items.forEach(i => {
            const m = menuItems.find(x => x.id === i.id);
            const qty = Math.floor(Number(i.quantity));
            if (!m || !(qty > 0)) return;
            const v = (m.variants || []).find(x => x.size === i.variant);
            if (!v && m.variants && m.variants.length) return;     // size no longer exists
            fixed.push({ ...i, name: m.name, veg: m.veg, quantity: qty, price: v ? v.price : m.price });
        });
        this.items = fixed;
        try { localStorage.setItem('kavya_cart', JSON.stringify(this.items)); } catch (e) {}
    }

    getTotals() {
        const subtotal = this.items.reduce((sum, i) => sum + ((Number(i.price) || 0) * (Number(i.quantity) || 0)), 0);
        // Same rules as the Admin Panel (KavyaRules in data.js): GST, delivery fee, free delivery from Rs 499
        const b = KavyaRules.bill({ subtotal, mode: billMode(), store: StoreSettings });
        return { subtotal, gst: b.gst, delivery: b.delivery, totalBeforeDiscount: b.total };
    }

    clearCart() {
        this.items = [];
        this.saveState();
    }

    saveState() {
        localStorage.setItem('kavya_cart', JSON.stringify(this.items));
    }
}

// Global Instances
window.Auth = new AuthManager();
window.Cart = new CartEngine();

// --- APP INITIALIZATION ---
let currentCategory = 'All';
let tableGuests = 2;

document.addEventListener('DOMContentLoaded', () => {
    // 🪑 QR TABLE: apply table mode first so the UI is correct from the start
    try { applyTableMode(); } catch(e) { console.error("Table Mode Error:", e); }

    // Basic Inits
    try { setupTopHeader(); } catch(e){}
    try { if(typeof categories !== 'undefined') renderCategories(); } catch(e){}
    try { if(typeof menuItems !== 'undefined') renderMenu(); } catch(e){}

    updateCartBadge();
    renderAuthPage();
    checkDiningStatus(); // Shows Pending Dining Status if exists

    // Show persistent tracking banner if order is active
    try { showActiveOrderBanner(); } catch(e){}
    // If the database never answers (offline), still drop an order banner older than 4 hours
    setTimeout(() => {
        try { const a = JSON.parse(localStorage.getItem('kavya_active_order') || 'null'); if (a && a.placedAt && Date.now() - a.placedAt > STALE_ORDER_MS) clearActiveOrder(); } catch (e) {}
    }, 10000);

    // 🚀 AUTO SLIDER LOGIC (Properly integrated here)
    try {
        let currentSlide = 0;
        const slides = document.querySelectorAll('.slide');
        if(slides.length > 0) {
            setInterval(() => {
                slides[currentSlide].classList.add('hidden-slide');
                currentSlide = (currentSlide + 1) % slides.length;
                slides[currentSlide].classList.remove('hidden-slide');
            }, 3500);
        }
    } catch(e) { console.error("Slider Init Error", e); }
});

// 📌 PERSISTENT ORDER BANNER LOGIC
window.showActiveOrderBanner = function() {
    let orderStr = localStorage.getItem('kavya_active_order');
    if(!orderStr) return;
    
    let order = JSON.parse(orderStr);
    let banner = document.getElementById('active-order-banner');
    
    if(!banner) {
        banner = document.createElement('div');
        banner.id = 'active-order-banner';
        // Placed just above the Zomato bottom navbar
        banner.style.cssText = 'position:fixed; bottom:80px; left:15px; right:15px; background:linear-gradient(135deg, #00c6ff, #0072ff); color:#fff; padding:15px 20px; border-radius:16px; font-weight:800; display:flex; justify-content:space-between; align-items:center; z-index:999; box-shadow:0 8px 25px rgba(0, 114, 255, 0.4); cursor:pointer; font-size: 14px;';
        
        banner.onclick = () => {
            let current = order;
            try { current = JSON.parse(localStorage.getItem('kavya_active_order')) || order; } catch(e) {}
            launchLiveTracking(current.id, current.docId);
        };
        document.body.appendChild(banner);
    }

    // 🪑 QR TABLE: show table number on the banner for dine-in orders
    const isDineIn = order.tableNumber !== null && order.tableNumber !== undefined;
    const tableTxt = isDineIn ? ` • Table ${esc(order.tableNumber)}` : '';

    banner.innerHTML = `
        <div style="display:flex; align-items:center; gap:10px;">
            <div style="background:#fff; color:#0072ff; width:30px; height:30px; border-radius:50%; display:flex; justify-content:center; align-items:center;">
                <i class="fa-solid ${isDineIn ? 'fa-utensils' : 'fa-motorcycle'}"></i>
            </div> 
            <span>Track Order ${esc(order.id)}${tableTxt}</span>
        </div> 
        <i class="fa-solid fa-chevron-right"></i>`;
    document.body.classList.toggle('has-minicart', Cart.items.length > 0);
};

function setupTopHeader() {
    if (Auth.user) {
        const picEl = document.getElementById('nav-profile-pic');
        if(picEl) picEl.src = Auth.profilePic;
        
        const coinEl = document.getElementById('top-coin-bal');
        if(coinEl) coinEl.innerText = Auth.coins;
    }
    const hr = new Date().getHours();
    const g = hr < 12 ? "Good Morning" : hr < 16 ? "Good Afternoon" : "Good Evening";
    const greetEl = document.getElementById('dynamic-greeting');
    if(greetEl) greetEl.innerText = `${g}, ${Auth.user || 'Legend'}!`;
}

function renderCategories() {
    const cont = document.getElementById('category-scroll-container');
    if (!cont) return;
    cont.innerHTML = '';
    categories.forEach(cat => {
        const icon = cat.img
            ? `<img src="${esc(cat.img)}" loading="lazy" alt="${esc(cat.name)}">`
            : `<div class="z-cat-emoji">${esc(cat.emoji || CAT_EMOJI[cat.id] || '🍽️')}</div>`;
        cont.innerHTML += `
            <div class="z-cat-item ${cat.id === 'All' ? 'active' : ''}" onclick="setCategory('${esc(cat.id)}', this)">
                <div class="z-cat-icon">${icon}</div>
                <span>${esc(cat.name)}</span>
            </div>`;
    });
}

window.setCategory = function(id, el) {
    currentCategory = id;
    document.querySelectorAll('.z-cat-item').forEach(b => b.classList.remove('active'));
    if(el) el.classList.add('active');
    renderMenu();
};

// 🔎 SEARCH: looks across ALL categories (not only the selected one), ignores case / extra spaces,
// matches partial words and common alternate spellings (noodles = chowmein, naan = roti, kabab = kebab ...)
const SEARCH_ALIASES = [
    ['noodles', 'noodle', 'chowmein', 'chow mein', 'chaumin'],
    ['roti', 'naan', 'nan', 'paratha', 'kulcha', 'bread', 'tandoori roti'],
    ['pulao', 'pulav', 'pilaf', 'pilau'],
    ['kebab', 'kabab', 'kebap'],
    ['lollipop', 'lollypop'],
    ['pakora', 'pakoda', 'pakode', 'pakoray'],
    ['matar', 'mutter', 'mattar', 'peas'],
    ['mushroom', 'mashroom', 'mushrum'],
    ['manchurian', 'manchuria', 'manchow'],
    ['chilli', 'chili', 'chilly'],
    ['biryani', 'biriyani', 'briyani', 'biriani'],
    ['egg', 'anda'],
    ['dal', 'daal', 'dhal']
];
function normSearch(text) {
    return String(text || '').toLowerCase().replace(/non[\s-]*veg(etarian)?/g, ' nonveg ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function searchHaystack(item) {
    // name + description only; "Non-Veg" inside a name is not the word "veg" (veg / non-veg are matched through item.veg)
    return ' ' + normSearch([item.name, item.meta].join(' ')).replace(/\bnonveg\b/g, '') + ' ';
}
// Category words are matched exactly as typed (no aliases), so "noodles" does not drag in a whole category
const SEARCH_CATEGORY_WORDS = { Biryani: 'biryani', Rolls: 'rolls roll', Starters: 'starters starter', Chicken: 'chicken', Kebab: 'kebab', Dal: 'dal', Chinese: 'chinese' };
function categoryHaystack(item) { return ' ' + (SEARCH_CATEGORY_WORDS[item.category] || '') + ' '; }
function matchesSearch(item, query) {
    const q = normSearch(query);
    if (!q) return true;
    const hay = searchHaystack(item);
    return q.split(' ').every(tok => {
        if (tok === 'nonveg') return item.veg === false;
        if (tok === 'veg' || tok === 'vegetarian') return item.veg === true;
        // alternate spellings / related words
        const variants = [tok];
        SEARCH_ALIASES.forEach(group => { if (group.some(w => w === tok || (tok.length >= 3 && w.indexOf(tok) === 0))) group.forEach(w => variants.push(w)); });
        // a typed word matches the START of any word in the dish text ("chick" finds "chicken")
        return variants.some(v => hay.indexOf(' ' + v) > -1) || categoryHaystack(item).indexOf(' ' + tok) > -1;
    });
}
function currentSearchText() {
    const el = document.getElementById('main-search');
    return el ? el.value.trim() : '';
}
function paintSearchClear() {
    const x = document.getElementById('search-clear');
    if (x) x.classList.toggle('hidden', !currentSearchText());
}
window.filterMenu = function() {
    // while searching, always search the whole menu: move the highlight to "All"
    if (currentSearchText() && currentCategory !== 'All') {
        currentCategory = 'All';
        document.querySelectorAll('.z-cat-item').forEach((b, i) => b.classList.toggle('active', i === 0));
    }
    paintSearchClear();
    renderMenu();
};
window.clearSearch = function() {
    const el = document.getElementById('main-search');
    if (el) { el.value = ''; el.focus(); }
    paintSearchClear();
    renderMenu();
};

// 🧠 SAFE ACTION HANDLER (Guarantees ADD button won't freeze)
window.safeAction = function(type, id) {
    try {
        if (type === 'smart') openSmartSelector(id);
        else if (type === 'add') addDirectly(id);
        else if (type === 'qty') updateQtyDirect(id);
    } catch (e) {
        console.error("Action Error:", e);
    }
};

// opts.animate === false -> re-draw quietly (used after add-to-cart so cards do not re-animate)
function renderMenu(opts) {
    const animate = !(opts && opts.animate === false);
    const searchEl = document.getElementById('main-search');
    const search = searchEl ? searchEl.value : '';
    const container = document.getElementById('menu-items-container');
    if(!container) return;
    
    container.classList.add('z-menu-feed');
    container.classList.toggle('z-no-anim', !animate);
    container.innerHTML = '';

    const filtered = menuItems.filter(i => (currentCategory === 'All' || i.category === currentCategory) && matchesSearch(i, search));
    
    if (filtered.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:60px 20px;">
                <i class="fa-solid fa-utensils" style="font-size:40px; color:#333; margin-bottom:15px;"></i>
                <h3 style="color:#888;">No dishes found${search.trim() ? ` for “${esc(search.trim())}”` : ''}</h3>
                ${search.trim() ? `<p style="color:#666; font-size:13px; margin-top:8px;">Try a shorter word like “paneer”, “biryani” or “roll”.</p><button class="z-gold-btn" style="width:auto; padding:12px 26px; margin-top:18px; font-size:14px;" onclick="clearSearch()">Clear search</button>` : ''}
            </div>`;
        return;
    }

    const justAdded = window.__justAdded; window.__justAdded = null;
    let html = '';

    filtered.forEach((item, idx) => {
        const cartItems = Cart.items.filter(i => i.id === item.id);
        const totalQty = cartItems.reduce((sum, i) => sum + i.quantity, 0);
        const sold = isSoldOut(item.id);
        
        const vegColor = item.veg ? 'var(--z-green)' : 'var(--z-red)';
        const displayStrike = item.strikePrice ? `<span style="text-decoration: line-through; color: #888; font-size: 12px; margin-right: 5px;">₹${item.strikePrice}</span>` : '';
        const needsSmartPopup = (item.variants && item.variants.length > 1) || item.needsSpice;
        const pop = (justAdded === item.id) ? ' z-pop' : '';

        let actionBtn;
        if (sold) {
            actionBtn = `<button class="z-add-btn z-sold-btn" disabled>SOLD OUT</button>`;
        } else if (totalQty > 0) {
            actionBtn = `<div class="z-qty-box${pop}" style="background:var(--z-gold); color:#000; border:none;" onclick="safeAction('${needsSmartPopup ? 'smart' : 'qty'}', '${item.id}')">
                <span style="font-weight:900; margin:0 10px;">${totalQty} Added</span> 
                <i class="fa-solid fa-pen-to-square text-xs"></i>
               </div>`;
        } else {
            actionBtn = `<button class="z-add-btn" onclick="safeAction('${needsSmartPopup ? 'smart' : 'add'}', '${item.id}')">
                ADD <i class="fa-solid fa-plus text-xs" style="margin-left:4px;"></i>
               </button>`;
        }

        const delay = animate ? `style="animation-delay:${Math.min(idx, 8) * 60}ms"` : '';

        html += `
        <div class="z-food-card ${item.veg ? 'is-veg' : 'is-nonveg'}${sold ? ' sold' : ''}" ${delay}>
            <div class="z-food-img-box">
                <img src="${esc(dishImage(item))}" alt="${esc(item.name)}" data-name="${esc(item.name)}" data-emoji="${esc(dishEmoji(item))}" loading="lazy" onerror="dishImgFail(this)">
                ${sold ? '<div class="z-sold-tag">SOLD OUT</div>' : ''}
                <div class="z-bookmark-btn" onclick="UI.toggleBookmark(this)">
                    <i class="fa-regular fa-bookmark"></i>
                </div>
            </div>
            <div class="z-food-info">
                <div class="z-food-details">
                    <div class="z-veg-dot" style="border: 1px solid ${vegColor};">
                        <div class="z-veg-inner" style="background:${vegColor};"></div>
                    </div>
                    <h3 class="z-food-title">${esc(item.name)}</h3>
                    <div class="z-rating-tag"><i class="fa-solid fa-star"></i> ${esc(item.rating)}</div>
                    <div class="text-xs text-muted font-weight-600">${esc(item.meta)}</div>
                    <div class="z-food-price">${displayStrike}₹${item.price}</div>
                </div>
                <div>${actionBtn}</div>
            </div>
        </div>`;
    });
    container.innerHTML = html;
}

function bumpCart() {
    const icon = document.querySelector('.z-cart-tab i');
    if (!icon) return;
    icon.classList.remove('z-cart-bump');
    void icon.offsetWidth;
    icon.classList.add('z-cart-bump');
}

window.addDirectly = function(id) {
    if (!Auth.user) { 
        if(typeof UI !== 'undefined' && UI.showToast) {
            UI.showToast("Login required to order!", "error"); 
        }
        return openPage('login-page'); 
    }
    if (isSoldOut(id)) { toast("Sorry, this dish is sold out right now.", "error"); return; }
    const item = menuItems.find(i => i.id === id);
    const variant = item.variants ? item.variants[0] : {size: 'Regular', price: item.price};
    
    Cart.addItem(item, variant.size, variant.price, 'None');
    window.__justAdded = id;
    updateCartBadge();
    renderMenu({ animate: false });
    bumpCart();
    
    if(typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast(`Added ${item.name} to cart`);
    }
};

window.updateQtyDirect = function(id) {
    if (!Auth.user) return;
    const item = Cart.items.find(i => i.id === id);
    if(item) {
        Cart.updateQty(item.id, item.variant, item.spice, 1);
        window.__justAdded = id;
        updateCartBadge();
        renderMenu({ animate: false });
        bumpCart();
    }
};

// 🚀 DYNAMIC SMART POPUP INJECTOR
window.openSmartSelector = function(id) {
    if (!Auth.user) { 
        if(typeof UI !== 'undefined' && UI.showToast) {
            UI.showToast("Login required to order!", "error"); 
        }
        return openPage('login-page'); 
    }
    if (isSoldOut(id)) { toast("Sorry, this dish is sold out right now.", "error"); return; }
    const item = menuItems.find(i => i.id === id);
    
    let modal = document.getElementById('dynamic-smart-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'dynamic-smart-modal';
        modal.className = 'z-overlay'; 
        modal.addEventListener('click', (e) => { if (e.target === modal) closeDynamicModal(); });
        document.body.appendChild(modal);
    }

    let variantHTML = '';
    if (item.variants && item.variants.length > 1) {
        variantHTML = `
            <h4 style="color:#fff; margin-bottom:10px;">Select Portion/Size</h4>
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:20px;">`;
            
        item.variants.forEach((v, idx) => {
            variantHTML += `
                <div class="z-spice-btn ${idx === 0 ? 'active' : ''}" style="flex:1; border:1px solid var(--z-gold); color:var(--z-gold);" onclick="selectVariant(this, '${esc(v.size)}', ${v.price})" data-size="${esc(v.size)}" data-price="${v.price}">
                    ${esc(v.size)} - ₹${v.price}
                </div>`;
        });
        variantHTML += `</div>`;
    }

    // 🌶️ Spice selector only appears for dishes flagged needsSpice in data.js
    let spiceHTML = '';
    if (item.needsSpice) {
        spiceHTML = `
            <h4 style="color:#fff; margin-bottom:10px;">Spice Level</h4>
            <div style="display:flex; gap:10px; margin-bottom:20px;">
                ${SPICE_LEVELS.map((s, i) => `<div class="z-spice-btn ${i === 0 ? 'active' : ''}" onclick="selectSpice(this, '${s.value}')" data-spice="${s.value}">${s.emoji} ${s.label}</div>`).join('')}
            </div>`;
    }

    const startPrice = (item.variants && item.variants[0]) ? item.variants[0].price : item.price;

    modal.innerHTML = `
        <div class="z-bottom-sheet z-slide-up" style="position:absolute; bottom:0; width:100%; max-width:600px;">
            <div class="z-sheet-handle"></div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
                <h3 style="color:#fff; font-weight:900;">${esc(item.name)}</h3>
                <button onclick="closeDynamicModal()" style="background:transparent; color:#888; border:none; font-size:24px; cursor:pointer;">
                    <i class="fa-solid fa-circle-xmark"></i>
                </button>
            </div>
            ${variantHTML}
            ${spiceHTML}
            <button id="smart-add-btn" class="z-gold-btn" style="width:100%; margin-top:10px; font-weight:900;" onclick="confirmSmartAdd('${item.id}')">
                Add to Cart • ₹${startPrice} <i class="fa-solid fa-arrow-right"></i>
            </button>
        </div>
    `;
    
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('open'), 10);
};

window.selectVariant = function(el, size, price) {
    el.parentElement.querySelectorAll('.z-spice-btn').forEach(b => b.classList.remove('active'));
    el.classList.add('active');
    const btn = document.getElementById('smart-add-btn');
    if (btn) btn.innerHTML = `Add to Cart • ₹${price} <i class="fa-solid fa-arrow-right"></i>`;
};

window.selectSpice = function(el, level) {
    el.parentElement.querySelectorAll('.z-spice-btn').forEach(b => b.classList.remove('active'));
    el.classList.add('active');
};

window.closeDynamicModal = function() {
    const modal = document.getElementById('dynamic-smart-modal');
    if(modal) {
        modal.classList.remove('open');
        setTimeout(() => modal.style.display = 'none', 300);
    }
};

window.confirmSmartAdd = function(id) {
    const item = menuItems.find(i => i.id === id);
    const modal = document.getElementById('dynamic-smart-modal');
    
    let variantSize = 'Regular', exactPrice = item.price;
    if (item.variants && item.variants.length > 1) {
        const activeVariant = modal.querySelector('div[data-size].active');
        if(activeVariant) {
            variantSize = activeVariant.getAttribute('data-size');
            exactPrice = parseFloat(activeVariant.getAttribute('data-price'));
        }
    } else if (item.variants) {
        variantSize = item.variants[0].size;
        exactPrice = item.variants[0].price;
    }

    let spiceLevel = 'None';
    if (item.needsSpice) {
        const activeSpice = modal.querySelector('div[data-spice].active');
        if(activeSpice) spiceLevel = activeSpice.getAttribute('data-spice');
    }

    Cart.addItem(item, variantSize, exactPrice, spiceLevel);
    window.__justAdded = id;
    closeDynamicModal();
    updateCartBadge();
    renderMenu({ animate: false });
    bumpCart();
    
    if(typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast(`Added ${item.name} (${variantSize}) to cart`);
    }
};

function updateCartBadge() {
    let total = Cart.items.reduce((sum, item) => sum + item.quantity, 0);
    const badge = document.getElementById('nav-cart-count');

    // 🛒 Sticky mini cart bar
    let mini = document.getElementById('mini-cart');
    if (!mini) {
        mini = document.createElement('div');
        mini.id = 'mini-cart';
        mini.onclick = () => openPage('cart-page');
        document.body.appendChild(mini);
    }
    if (total > 0) {
        mini.innerHTML = `<div><b>${total} item${total > 1 ? 's' : ''} in cart</b><small>₹${Cart.getTotals().subtotal} + taxes</small></div><span>View Cart <i class="fa-solid fa-arrow-right"></i></span>`;
        mini.classList.add('show');
    } else {
        mini.classList.remove('show');
    }
    document.body.classList.toggle('has-minicart', total > 0 && !!document.getElementById('active-order-banner'));

    if (!badge) return;
    
    if (total > 0) { 
        badge.classList.remove('hidden'); 
        badge.innerText = total; 
        const tab = document.querySelector('.z-cart-tab i');
        if(tab) tab.style.color = 'var(--z-red)'; 
    } else { 
        badge.classList.add('hidden'); 
        const tab = document.querySelector('.z-cart-tab i');
        if(tab) tab.style.color = 'var(--z-muted)'; 
        const cartPage = document.getElementById('cart-page');
        if(cartPage && cartPage.classList.contains('open')) renderCartSheet();
    }
}

// 🧾 BILL STATE (fulfilment mode, coupon and coins). Rules live in KavyaRules (data.js) so the admin panel agrees.
const BillUI = { mode: 'delivery', coupon: '', useCoins: false };
function billMode() { return TableMode.active ? 'dine' : BillUI.mode; }
function currentBill() {
    const subtotal = Cart.items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0);
    return KavyaRules.bill({ subtotal, mode: billMode(), store: StoreSettings, couponCode: BillUI.coupon, useCoins: BillUI.useCoins, coinBalance: Auth.coins });
}
function keepAddressDraft() {
    const a = document.getElementById('cart-address');
    if (a) Cart.address = a.value;
}
window.setFulfilment = function(mode) {
    keepAddressDraft();
    BillUI.mode = mode === 'pickup' ? 'pickup' : 'delivery';
    renderCartSheet();
};
window.toggleCoins = function(el) {
    keepAddressDraft();
    BillUI.useCoins = !!(el && el.checked);
    if (BillUI.useCoins && currentBill().coinDiscount <= 0) {
        BillUI.useCoins = false;
        toast("Coins can't be used on this order", "error");
    }
    renderCartSheet();
};
window.applyCoupon = function() {
    keepAddressDraft();
    const input = document.getElementById('coupon-input');
    const code = input ? input.value : '';
    const subtotal = Cart.items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0);
    const r = KavyaRules.coupon(code, subtotal);
    if (!r.ok) { BillUI.coupon = ''; toast(r.message || 'Enter a coupon code', 'error'); renderCartSheet(); return; }
    BillUI.coupon = r.code;
    if (BillUI.useCoins) { BillUI.useCoins = false; toast("Coupon applied. Coins can't be used together with a coupon."); }
    else toast(r.message);
    renderCartSheet();
};
window.removeCoupon = function() { keepAddressDraft(); BillUI.coupon = ''; renderCartSheet(); };

// 🔐 SECURE CHECKOUT RENDERER
window.renderCartSheet = function() {
    const c = document.getElementById('cart-items-container');
    if(!c) return;
    c.innerHTML = '';
    
    if (Cart.items.length === 0) {
        c.innerHTML = `
            <div style="text-align:center; padding:100px 20px;">
                <i class="fa-solid fa-cart-shopping" style="font-size:60px; color:#222; margin-bottom:20px;"></i>
                <h3 style="color:#fff;">Cart is Empty</h3>
                <p class="text-muted text-sm mt-10">Good food is always cooking!</p>
                <button class="z-gold-btn mt-20" onclick="closePage('cart-page')">Browse Menu</button>
            </div>`;
        return;
    }

    const bill = currentBill();
    const mode = billMode();

    if (StoreSettings.isOpen === false) {
        c.innerHTML += `<div class="z-closed-bar" style="border-radius:12px; margin-bottom:16px;"><i class="fa-solid fa-moon"></i> ${esc(StoreSettings.closedMessage || 'We are closed right now. Ordering is paused.')}</div>`;
    }
    const soldInCart = Cart.items.filter(i => isSoldOut(i.id));
    if (soldInCart.length) {
        c.innerHTML += `<div class="z-closed-bar" style="border-radius:12px; margin-bottom:16px;">Sold out now: ${soldInCart.map(i => esc(i.name)).join(', ')}. Please remove to continue.</div>`;
    }

    if (TableMode.active) {
        // 🪑 QR TABLE: replace Delivery Address + GPS block with a Table card
        c.innerHTML += `
            <div style="background:rgba(212,175,55,0.08); padding:18px; border-radius:16px; margin-bottom:20px; border:1px dashed var(--z-gold); display:flex; align-items:center; gap:14px;">
                <div style="background:var(--z-gold); color:#000; width:44px; height:44px; border-radius:50%; display:flex; justify-content:center; align-items:center; font-size:18px;">
                    <i class="fa-solid fa-chair"></i>
                </div>
                <div>
                    <div style="color:#fff; font-weight:900; font-size:16px;">Dining at Table ${esc(TableMode.number)}</div>
                    <div style="color:#888; font-size:12px; margin-top:2px;">Your food will be served at your table.</div>
                </div>
            </div>
            <h4 style="color:#fff; margin-bottom:15px; font-weight:800;">Your Food</h4>
        `;
    } else {
        const toggle = `
            <div class="z-mode-toggle">
                <button class="${mode === 'delivery' ? 'active' : ''}" onclick="setFulfilment('delivery')"><i class="fa-solid fa-motorcycle"></i> Delivery</button>
                <button class="${mode === 'pickup' ? 'active' : ''}" onclick="setFulfilment('pickup')"><i class="fa-solid fa-bag-shopping"></i> Self-Pickup</button>
            </div>`;
        if (mode === 'pickup') {
            c.innerHTML += `${toggle}
            <div style="background:rgba(212,175,55,0.08); padding:18px; border-radius:16px; margin-bottom:20px; border:1px dashed var(--z-gold);">
                <div style="color:#fff; font-weight:900; font-size:15px;"><i class="fa-solid fa-store"></i> Pick up at Kavya Family Restaurant</div>
                <div style="color:#888; font-size:12px; margin-top:4px;">No delivery fee. We will keep your order ready for pickup.</div>
            </div>
            <h4 style="color:#fff; margin-bottom:15px; font-weight:800;">Your Food</h4>
            `;
        } else {
            const minNote = bill.deliveryBlocked
                ? `<div class="z-note warn">Home delivery needs a minimum food order of ₹${APP_CONFIG.min_delivery_order}. Add ₹${APP_CONFIG.min_delivery_order - bill.subtotal} more, or choose <b>Self-Pickup</b>.</div>`
                : '';
            c.innerHTML += `${toggle}${minNote}
            <div style="background:#111; padding:18px; border-radius:16px; margin-bottom:20px; border:1px solid #222;">
                <label style="color:#888; font-size:12px; display:flex; justify-content:space-between; align-items:center;">
                    Delivery Address 
                    <span style="color:var(--z-neon); cursor:pointer; font-weight:700;" onclick="requestHighAccuracyGPS()">
                        <i class="fa-solid fa-location-crosshairs"></i> Get GPS
                    </span>
                </label>
                <textarea id="cart-address" class="z-input mt-10" rows="2" placeholder="Enter complete address..." oninput="Cart.address=this.value">${esc(Cart.address)}</textarea>
                <div id="gps-status-badge" style="font-size:11px; color:var(--z-green); margin-top:5px; font-weight:700; display:${Cart.gpsLink ? 'block' : 'none'};">
                    <i class="fa-solid fa-satellite-dish"></i> GPS Coordinates Locked
                </div>
            </div>
            <h4 style="color:#fff; margin-bottom:15px; font-weight:800;">Your Food</h4>
            `;
        }
    }

    Cart.items.forEach(i => {
        let metaTxt = i.variant;
        if(i.spice !== 'None') metaTxt += ` | Spice: ${spiceLabel(i.spice)}`;
        
        c.innerHTML += `
        <div style="display:flex; justify-content:space-between; align-items:center; background:#111; padding:15px; border-radius:16px; margin-bottom:12px; border:1px solid #222;">
            <div style="width:55%;">
                <div style="font-size:15px; color:#fff; font-weight:700;">${esc(i.name)}</div>
                <div style="font-size:11px; color:#888; margin-top:2px;">${esc(metaTxt)}</div>
                <div style="font-size:16px; color:#fff; font-weight:800; margin-top:6px;">₹${i.price * i.quantity}</div>
            </div>
            <div class="z-qty-box">
                <button onclick="keepAddressDraft(); Cart.updateQty('${i.id}', '${i.variant}', '${i.spice}', -1); renderCartSheet(); updateCartBadge(); renderMenu({animate:false});">-</button>
                <span style="color:#fff; font-weight:800;">${i.quantity}</span>
                <button onclick="keepAddressDraft(); Cart.updateQty('${i.id}', '${i.variant}', '${i.spice}', 1); renderCartSheet(); updateCartBadge(); renderMenu({animate:false});">+</button>
            </div>
        </div>`;
    });

    // Delivery fee row only for home delivery
    const deliveryRow = mode !== 'delivery' ? '' : `
            <div style="display:flex; justify-content:space-between; font-size:14px; color:#ccc; margin-bottom:12px;">
                <span>Delivery Fee</span>
                <span style="color:${bill.delivery === 0 ? 'var(--z-green)' : '#ccc'}; font-weight:700;">
                    ${bill.delivery === 0 ? 'FREE' : '₹'+bill.delivery}
                </span>
            </div>`;
    const freeHint = (mode === 'delivery' && bill.delivery > 0)
        ? `<div style="font-size:11px; color:#888; margin:-6px 0 12px;">Add ₹${Math.max(0, KavyaRules.freeAbove(StoreSettings) - bill.subtotal)} more for FREE delivery</div>` : '';

    // 🎟️ coupon and 🪙 coins (never together)
    const couponApplied = bill.couponDiscount > 0;
    const coinCap = KavyaRules.coinLimit(bill.subtotal);
    let coinNote = `Redeem Coins (Bal: ${Auth.coins}) · up to ₹${coinCap}`;
    let coinDisabled = false;
    if (couponApplied) { coinNote = "Coins can't be combined with a coupon"; coinDisabled = true; }
    else if (coinCap === 0) { coinNote = `Coins can be used on food orders of ₹${APP_CONFIG.coin_redeem_min_subtotal}+`; coinDisabled = true; }
    else if (Auth.coins <= 0) { coinNote = 'No coins to redeem yet'; coinDisabled = true; }
    const couponRaw = KavyaRules.coupon(BillUI.coupon, bill.subtotal);
    const couponMsg = BillUI.coupon && !couponRaw.ok ? `<div class="z-coupon-msg bad">${esc(couponRaw.message)}</div>` : (couponApplied ? `<div class="z-coupon-msg ok">${esc(bill.couponMessage)}</div>` : '');

    const cashBtnLabel = TableMode.active ? 'Cash at Table' : (mode === 'pickup' ? 'Pay at Pickup' : 'Cash (COD)');
    const mainBtnLabel = TableMode.active
        ? `Order for Table: ${esc(TableMode.number)}<div style="font-size:11px; font-weight:700; opacity:0.9; margin-top:2px;">Pay via UPI <i class="fa-solid fa-bolt"></i></div>`
        : `Pay via UPI <i class="fa-solid fa-bolt" style="margin-left:5px;"></i>`;
    const blockedStyle = bill.deliveryBlocked ? ' opacity:.45;' : '';

    c.innerHTML += `
        <div style="background:#111; padding:20px; border-radius:16px; margin-top:25px; border:1px solid #222;">
            <div style="display:flex; justify-content:space-between; font-size:14px; color:#ccc; margin-bottom:12px;">
                <span>Item Total</span><span>₹${bill.subtotal}</span>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:14px; color:#ccc; margin-bottom:12px;">
                <span>Govt. Taxes (GST)</span><span>₹${bill.gst}</span>
            </div>
            ${deliveryRow}${freeHint}
            ${couponApplied ? `<div style="display:flex; justify-content:space-between; font-size:14px; color:var(--z-green); margin-bottom:12px; font-weight:800;"><span>Coupon ${esc(bill.couponCode)}</span><span>-₹${bill.couponDiscount}</span></div>` : ''}
            ${bill.coinDiscount > 0 ? `<div style="display:flex; justify-content:space-between; font-size:14px; color:var(--z-green); margin-bottom:12px; font-weight:800;"><span>Kavya Coins</span><span>-₹${bill.coinDiscount}</span></div>` : ''}

            <div class="z-coupon-row">
                <input id="coupon-input" class="z-input" placeholder="Coupon code" value="${esc(BillUI.coupon)}" ${bill.coinDiscount > 0 ? 'disabled' : ''} autocomplete="off" autocapitalize="characters">
                ${couponApplied
                    ? `<button type="button" onclick="removeCoupon()">Remove</button>`
                    : `<button type="button" onclick="applyCoupon()" ${bill.coinDiscount > 0 ? 'disabled' : ''}>Apply</button>`}
            </div>
            ${couponMsg}
            
            <div style="background: rgba(212,175,55,0.08); border: 1px dashed var(--z-gold); padding: 14px; border-radius: 12px; display:flex; justify-content:space-between; align-items:center; margin:14px 0 18px; ${coinDisabled ? 'opacity:.6;' : ''}">
                <div style="display:flex; align-items:center; gap:10px;">
                    <input type="checkbox" id="coins-check" onchange="toggleCoins(this)" ${BillUI.useCoins && bill.coinDiscount > 0 ? 'checked' : ''} ${coinDisabled ? 'disabled' : ''} style="width:18px; height:18px; accent-color: var(--z-gold);">
                    <label for="coins-check" style="font-size:13px; color:var(--z-gold); font-weight:700;">${esc(coinNote)}</label>
                </div>
            </div>
            
            <div style="display:flex; justify-content:space-between; color:#fff; font-size:20px; font-weight:900; border-top:1px dashed #444; padding-top:18px;">
                <span>Grand Total</span>
                <span style="color:var(--z-neon);">₹<span id="bill-total">${bill.total}</span></span>
            </div>
        </div>
        
        <div style="display:flex; gap:12px; margin-top:30px;${blockedStyle}">
            <button style="flex:1; background:#222; color:#fff; border:1px solid #444; padding:16px; border-radius:14px; font-weight:800;" onclick="placeOrder('COD')">${cashBtnLabel}</button>
            <button style="flex:1.5; background:var(--z-red); color:#fff; border:none; padding:16px; border-radius:14px; font-weight:900; box-shadow:0 6px 15px rgba(226,55,68,0.4);" onclick="placeOrder('UPI')">${mainBtnLabel}</button>
        </div>`;
};

// kept for older callers: re-draws the bill after coins / coupon changes
window.calculateFinalBill = function() { renderCartSheet(); };

// 📍 REAL GPS TRACKING LOGIC
window.requestHighAccuracyGPS = function() {
    if (!Auth.user) {
        if(typeof UI !== 'undefined' && UI.showToast) {
            UI.showToast("Please login to use GPS", "error");
        }
        return;
    }
    
    if(typeof UI !== 'undefined' && UI.showToast) {
        UI.showToast("📡 Connecting to Satellite GPS...");
    }
    
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                const mapLink = `https://www.google.com/maps?q=${lat},${lng}`;
                
                Cart.gpsLink = mapLink;
                localStorage.setItem('kavya_gps', mapLink);
                
                const cartAdd = document.getElementById('cart-address');
                if(cartAdd && cartAdd.value.trim() === '') {
                    cartAdd.value = "GPS Location Pinned. Please add House/Flat No.";
                }
                
                const badge = document.getElementById('gps-status-badge');
                if(badge) badge.style.display = 'block';
                
                if(typeof UI !== 'undefined' && UI.showToast) {
                    UI.showToast("📍 Location Locked! Map link generated for Admin.");
                }
            },
            (error) => {
                if(typeof UI !== 'undefined' && UI.showToast) {
                    UI.showToast("GPS Error: Please enable location permissions.", "error");
                }
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    } else {
        if(typeof UI !== 'undefined' && UI.showToast) {
            UI.showToast("GPS not supported on this device", "error");
        }
    }
};

// 🚀 FIREBASE ORDER PUSH, LIVE TRACKING & DIRECT UPI TRIGGER
let placingOrder = false;
window.placeOrder = async function(method) {
    if (placingOrder) return; // stops double-tap duplicate orders

    // 🏪 Restaurant closed from the Admin Panel
    if (StoreSettings.isOpen === false) {
        toast(StoreSettings.closedMessage || "We are closed right now. Please order later.", "error");
        return;
    }
    // 🚫 Dish sold out after it was added to the cart
    const soldInCart = Cart.items.filter(i => isSoldOut(i.id));
    if (soldInCart.length) {
        toast(`Sold out: ${soldInCart.map(i => i.name).join(', ')}. Please remove it from the cart.`, "error");
        renderCartSheet();
        return;
    }
    if (!Cart.items.length) { toast("Your cart is empty.", "error"); return; }

    // 🚚 Home delivery minimum (Self-Pickup and Dine-in have no minimum)
    const bill = currentBill();
    if (bill.deliveryBlocked) {
        toast(`Home delivery needs a minimum food order of ₹${APP_CONFIG.min_delivery_order}. Add more items or choose Self-Pickup.`, "error");
        return;
    }

    const mode = billMode();                 // 'dine' | 'pickup' | 'delivery'

    // 🪑 QR TABLE / Pickup: no delivery address needed
    const addEl = document.getElementById('cart-address');
    const add = mode === 'dine'
        ? `Dine-in: Table ${TableMode.number}`
        : mode === 'pickup' ? 'Self-Pickup at restaurant'
        : (addEl ? addEl.value : (Cart.address || ''));
    
    if (mode === 'delivery' && add.trim() === "") {
        toast("Delivery Address is mandatory!", "error");
        return;
    }

    placingOrder = true;
    try {
    // Only save a delivery address for real delivery orders
    if (mode === 'delivery') {
        Cart.address = add;
        localStorage.setItem('kavya_address', add);
    }

    const finalTotal = bill.total;
    const coinsUsed = bill.coinDiscount;
    
    const orderId = 'ORD' + Math.floor(Math.random() * 900000 + 100000);

    // 🔐 4-digit delivery PIN (customer shows it to the rider; the admin panel asks for it)
    const otpBuf = new Uint32Array(1);
    (window.crypto || window.msCrypto).getRandomValues(otpBuf);
    const deliveryOtp = String(1000 + (otpBuf[0] % 9000));

    // 🪑 Table QR scanned  -> orderType: 'Dine-in',  tableNumber: 5 (number)
    //    Self-Pickup       -> orderType: 'Pickup',   tableNumber: null
    //    No table in URL   -> orderType: 'Delivery', tableNumber: null
    const orderType = mode === 'dine' ? 'Dine-in' : mode === 'pickup' ? 'Pickup' : 'Delivery';
    const tableNumber = TableMode.dbValue();

    // Snapshot of the cart items (the cart is cleared below, after the save)
    const orderItems = JSON.parse(JSON.stringify(Cart.items));

    // The order document gets its own private random ID. Tracking uses it,
    // so customers can only open their own order (needed for secure Firestore rules).
    let orderRef = null;
    try {
        if (window.db && window.fbDoc && window.fbCollection) orderRef = window.fbDoc(window.fbCollection(window.db, "orders"));
    } catch (e) { console.error("Order ref error:", e); }
    const docId = orderRef ? orderRef.id : null;

    const payload = {
        orderId: orderId,
        customer: Auth.user, 
        phone: Auth.phone,
        items: orderItems, 
        totalAmount: finalTotal, 
        paymentMethod: method,
        orderType: orderType,                 // 'Dine-in', 'Pickup' or 'Delivery'
        tableNumber: tableNumber,             // e.g. 5 (null for delivery / pickup)
        address: add, 
        gpsLink: mode === 'dine' ? 'Not Applicable (Dine-in)' : mode === 'pickup' ? 'Not Applicable (Pickup)' : (Cart.gpsLink || 'Not Provided'),
        coinsRedeemed: coinsUsed,
        deliveryOtp: deliveryOtp,
        status: 'Preparing', 
        timestamp: window.fbServerTimestamp ? window.fbServerTimestamp() : null
    };
    if (bill.couponDiscount > 0) { payload.couponCode = bill.couponCode; payload.couponDiscount = bill.couponDiscount; }

    // 🔥 Send to Firebase Database FIRST (before the UPI app opens).
    // If it cannot be saved, the order is NOT shown as placed, the cart and coins stay untouched.
    try {
        if (orderRef && window.fbSetDoc) {
            await window.fbSetDoc(orderRef, payload);
        } else if (window.db && window.fbAddDoc) {
            const ref = await window.fbAddDoc(window.fbCollection(window.db, "orders"), payload);
            if (ref && ref.id) { orderRef = ref; }
        } else {
            throw new Error('Database not ready');
        }
    } catch(e) {
        console.error("Order could not be saved:", e);
        toast("Could not place your order. Please check your internet and try again.", "error");
        return;
    }
    const savedDocId = docId || (orderRef && orderRef.id) || null;
    notifyAdmin('order', savedDocId);      // non-blocking: rings the admin phone

    // ✅ Saved: now it is safe to use the coins and clear the cart
    if (coinsUsed > 0) Auth.deductCoins(coinsUsed);
    BillUI.coupon = ''; BillUI.useCoins = false;

    // 🔥 SAVE ACTIVE ORDER TO LOCALSTORAGE FOR PERSISTENT BANNER
    localStorage.setItem('kavya_active_order', JSON.stringify({
        id: orderId, 
        docId: savedDocId,
        amount: finalTotal, 
        method: method,
        orderType: orderType,
        tableNumber: tableNumber,
        placedAt: Date.now()
    }));

    Cart.clearCart();
    setupTopHeader();
    
    closePage('cart-page'); 
    updateCartBadge(); 
    renderMenu({ animate: false });
    
    showActiveOrderBanner();
    launchLiveTracking(orderId, savedDocId);

    // ⚡ DIRECT UPI DEEP LINKING (runs last, after the order is safely saved)
    if (method === 'UPI') {
        if(typeof UI !== 'undefined' && UI.showToast) UI.showToast("Opening Payment App...");
        const upiId = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.upi_id) ? APP_CONFIG.upi_id : 'merchant@upi';
        const merchantName = (typeof APP_CONFIG !== 'undefined' && APP_CONFIG.restaurant_name) ? APP_CONFIG.restaurant_name : 'Kavya Restaurant';
        const upiLink = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(merchantName)}&am=${finalTotal}&cu=INR&tn=Order_${orderId}`;
        setTimeout(() => { window.location.href = upiLink; }, 400);
    }
    } finally {
        placingOrder = false;
    }
};

// ⏱️ REAL-TIME LIVE ORDER TRACKING SCREEN (SYNCED WITH FIREBASE)
let trackUnsub = null;

function clearActiveOrder() {
    localStorage.removeItem('kavya_active_order');
    const banner = document.getElementById('active-order-banner');
    if (banner) banner.remove();
    document.body.classList.remove('has-minicart');
}

// 🔔 Tells the restaurant's phone app about a new order / table request.
// Fire-and-forget: it is never awaited and every error is swallowed, so a failing notification can never affect the customer.
function notifyAdmin(type, id) {
    try {
        if (!id || typeof fetch !== 'function') return;
        fetch('/api/notify-admin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: type, id: id }),
            keepalive: true            // still completes if the UPI app opens right after
        }).catch(function () {});
    } catch (e) {}
}

// 🪙 Coins are credited only when the order reaches Delivered (3% of the food value), once per order.
// If the restaurant cancels, coins the customer redeemed are given back (once).
const STALE_ORDER_MS = 4 * 60 * 60 * 1000;   // 4 hours
function onceFor(key, id) {
    let list = [];
    try { list = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) {}
    if (!Array.isArray(list)) list = [];
    if (list.indexOf(id) > -1) return false;
    list.push(id);
    try { localStorage.setItem(key, JSON.stringify(list.slice(-60))); } catch (e) {}
    return true;
}
function handleOrderUpdate(order, docId) {
    if (!order) return;
    const key = docId || order.orderId;
    let active = null;
    try { active = JSON.parse(localStorage.getItem('kavya_active_order') || 'null'); } catch (e) {}

    if (order.status === 'Delivered' && key && onceFor('kavya_coins_credited', key)) {
        const items = Array.isArray(order.items) ? order.items : [];
        const food = items.reduce((sum, i) => sum + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0) - (Number(order.couponDiscount) || 0);
        const earned = KavyaRules.coinsEarned(food);
        if (earned > 0) {
            Auth.earnCoins(earned);
            setupTopHeader();
            const el = document.getElementById('earned-coins');
            if (el) { el.innerText = earned; openPopup('coin-celebration'); }
        }
    }
    if (order.status === 'Cancelled' && key && onceFor('kavya_coins_refunded', key)) {
        const back = Number(order.coinsRedeemed) || 0;
        if (back > 0) { Auth.earnCoins(back); setupTopHeader(); toast(`${back} Kavya Coins returned to your wallet`); }
    }

    // Finished or old orders must never stay in the live banner
    const done = order.status === 'Delivered' || order.status === 'Cancelled';
    const placedAt = (active && active.placedAt) || (order.timestamp && order.timestamp.toMillis ? order.timestamp.toMillis() : 0);
    const stale = placedAt && (Date.now() - placedAt > STALE_ORDER_MS);
    if (active && (done || stale) && (!active.docId || active.docId === docId || active.id === order.orderId)) {
        clearActiveOrder();
        if (silentUnsub) { try { silentUnsub(); } catch (e) {} silentUnsub = null; }
    }
}
let silentUnsub = null;
function watchActiveOrderSilently() {
    let a = null;
    try { a = JSON.parse(localStorage.getItem('kavya_active_order') || 'null'); } catch (e) {}
    if (!a) return;
    if (!a.docId || !window.db || !window.fbDoc || !window.fbOnSnapshot) {
        if (a.placedAt && Date.now() - a.placedAt > STALE_ORDER_MS) clearActiveOrder();
        return;
    }
    if (silentUnsub) { try { silentUnsub(); } catch (e) {} }
    silentUnsub = window.fbOnSnapshot(window.fbDoc(window.db, 'orders', a.docId), (snap) => {
        if (snap.exists()) handleOrderUpdate(snap.data(), a.docId);
        else if (a.placedAt && Date.now() - a.placedAt > STALE_ORDER_MS) clearActiveOrder();
    }, () => {
        if (a.placedAt && Date.now() - a.placedAt > STALE_ORDER_MS) clearActiveOrder();
    });
}

function trackingHTML(order) {
    const dine = (order.orderType === 'Dine-in') || (order.tableNumber !== null && order.tableNumber !== undefined);
    const pickup = order.orderType === 'Pickup';
    const status = order.status;
    const cancelled = status === 'Cancelled';
    const delivered = status === 'Delivered';
    const out = status === 'Out for Delivery';

    // Color Logic based on Real-Time Status
    const prepColor = (status === 'Preparing' || out || delivered) ? 'var(--z-gold)' : '#333';
    const outColor = (out || delivered) ? 'var(--z-gold)' : '#333';
    const progress = delivered ? 100 : out ? 66 : 33;

    const items = Array.isArray(order.items) ? order.items : [];
    let itemsHtml = '<div style="margin-top:15px; border-top:1px dashed #333; padding-top:15px;">';
    items.forEach(item => {
        itemsHtml += `<div style="display:flex; justify-content:space-between; color:#ccc; font-size:13px; margin-bottom:8px; font-weight:700;"><span>${esc(item.quantity)}x ${esc(item.name)}</span><span style="color:#fff;">₹${(Number(item.price) || 0) * (Number(item.quantity) || 0)}</span></div>`;
    });
    itemsHtml += '</div>';

    // 🪑 QR TABLE: show table number in the header for dine-in orders
    const hasTable = order.tableNumber !== null && order.tableNumber !== undefined;
    const tableHeaderTxt = hasTable ? ` • Table ${esc(order.tableNumber)}` : '';

    const thirdLabel = dine ? 'Ready to Serve' : pickup ? 'Ready for Pickup' : 'On the Way';
    const statusText = cancelled ? 'Cancelled'
        : delivered ? (dine ? 'Served' : pickup ? 'Picked Up' : 'Delivered')
        : out ? (dine ? 'Ready to Serve' : pickup ? 'Ready for Pickup' : 'Out for Delivery')
        : status;
    const title = cancelled ? 'Order Cancelled'
        : delivered ? (dine ? 'Order Served! 🎉' : pickup ? 'Order Picked Up! 🎉' : 'Order Delivered! 🎉')
        : 'Track Your Order';
    const sub = cancelled ? esc(order.cancelReason || 'The restaurant could not accept this order.')
        : delivered ? ((dine || pickup) ? 'Enjoy your meal!' : 'Enjoy your delicious meal!')
        : 'Status: ' + esc(statusText);
    const eta = (!cancelled && status === 'Preparing' && order.prepMinutes)
        ? `<div style="color:var(--z-gold); font-weight:800; font-size:13px; margin-top:6px;">⏱ Ready in about ${esc(order.prepMinutes)} min</div>` : '';

    const hero = (dine || pickup)
        ? `<div style="height:160px; border-radius:20px; margin-bottom:15px; border:2px solid #222; display:flex; align-items:center; justify-content:center; font-size:64px; background:radial-gradient(circle at 30% 20%, #2b2412, #0b0b0b 70%);">${cancelled ? '❌' : (pickup ? '🛍️' : '🍽️')}</div>`
        : `<img src="https://images.unsplash.com/photo-1526367790999-0150786686a2?w=800&q=80" style="width:100%; height:160px; object-fit:cover; border-radius:20px; box-shadow:0 10px 30px rgba(0,0,0,0.8); margin-bottom:15px; border:2px solid #222;">`;

    const timeline = cancelled ? '' : `
        <div style="background:#111; border-radius:20px; padding:20px; border:1px solid #222; margin-bottom:20px;">
            <div style="display:flex; gap:15px;">
                <div style="display:flex; flex-direction:column; align-items:center; gap:5px;">
                    <div style="width:20px; height:20px; background:var(--z-green); border-radius:50%; display:flex; justify-content:center; align-items:center; color:#000; font-size:10px;"><i class="fa-solid fa-check"></i></div>
                    <div style="width:2px; height:30px; background:var(--z-green);"></div>
                    <div style="width:20px; height:20px; background:${prepColor}; border-radius:50%;"></div>
                    <div style="width:2px; height:30px; background:${prepColor === '#333' ? '#333' : 'var(--z-gold)'};"></div>
                    <div style="width:20px; height:20px; background:${outColor}; border-radius:50%;"></div>
                </div>
                <div style="display:flex; flex-direction:column; justify-content:space-between; padding-top:2px; padding-bottom:2px; width:100%;">
                    <div><h4 style="color:#fff; margin:0; font-size:15px;">Order Placed</h4></div>
                    <div style="margin-top:20px;"><h4 style="color:${prepColor === '#333' ? '#888' : '#fff'}; margin:0; font-size:15px;">Preparing</h4></div>
                    <div style="margin-top:20px;"><h4 style="color:${outColor === '#333' ? '#888' : '#fff'}; margin:0; font-size:15px;">${thirdLabel}</h4></div>
                </div>
            </div>
            ${itemsHtml}
        </div>`;

    // 🔐 4-digit delivery PIN: shown while the rider is on the way (home delivery only)
    const otpCard = (out && !dine && !pickup && order.deliveryOtp) ? `
        <div class="z-otp-card">
            <div class="z-otp-label">Delivery PIN - share with the rider</div>
            <div class="z-otp-digits">${String(order.deliveryOtp).split('').map(d => `<span>${esc(d)}</span>`).join('')}</div>
            <div class="z-otp-hint">Give this PIN only when your food reaches you.</div>
        </div>` : '';

    const cancelledItems = cancelled ? `<div style="background:#111; border-radius:20px; padding:20px; border:1px solid #222; margin-bottom:20px;">${itemsHtml}</div>` : '';
    const done = delivered || cancelled;

    return `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
            <i class="fa-solid fa-arrow-left" style="color:#fff; font-size:24px; cursor:pointer;" onclick="document.getElementById('live-tracking-screen').style.display='none'"></i>
            <span style="color:var(--z-gold); font-weight:800;">Order ${esc(order.orderId)}${tableHeaderTxt}</span>
            <i class="fa-solid fa-headset" style="color:#fff; font-size:20px;"></i>
        </div>
        
        <div style="text-align:center; margin-bottom:20px;">
            ${hero}
            <h2 style="color:#fff; font-weight:900; margin:0;">${title}</h2>
            <p style="color:${cancelled ? 'var(--z-red)' : 'var(--z-neon)'}; font-size:14px; font-weight:700; margin-top:5px;">${sub}</p>
            ${eta}
            ${cancelled ? '' : `<div class="z-track-bar"><i style="width:${progress}%"></i></div>`}
        </div>
        
        ${otpCard}${timeline}${cancelledItems}
        
        <div style="margin-top:auto; background:#111; padding:20px; border-radius:20px; border:1px solid #222; display:flex; justify-content:space-between; align-items:center;">
            <div>
                <span style="color:#888; font-size:12px;">Total ${cancelled ? '' : 'Paid '}(${esc(order.paymentMethod)})</span>
                <h3 style="color:#fff; margin:0; font-size:20px;">₹${esc(order.totalAmount)}</h3>
            </div>
            <button style="background:${done ? 'var(--z-green)' : 'var(--z-red)'}; color:${done ? '#000' : '#fff'}; border:none; padding:12px 20px; border-radius:10px; font-weight:800;" onclick="document.getElementById('live-tracking-screen').style.display='none'; ${done ? 'location.reload();' : ''}">
                ${done ? 'Done' : 'Close'}
            </button>
        </div>
    `;
}

window.launchLiveTracking = function(orderId, docId) {
    if (!docId) {
        try { docId = (JSON.parse(localStorage.getItem('kavya_active_order') || '{}') || {}).docId || null; } catch (e) {}
    }

    let trackScreen = document.getElementById('live-tracking-screen');
    if(!trackScreen) {
        trackScreen = document.createElement('div');
        trackScreen.id = 'live-tracking-screen';
        trackScreen.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:#050505; z-index:999999; overflow-y:auto; padding:20px; display:none; flex-direction:column;';
        document.body.appendChild(trackScreen);
    }
    
    trackScreen.style.display = 'flex';
    
    trackScreen.dataset.loaded = '';
    // Show Loading state while fetching real-time data
    trackScreen.innerHTML = `<div style="color:var(--z-gold); text-align:center; margin-top:100px; font-size:20px; font-weight:800;"><i class="fa-solid fa-circle-notch fa-spin"></i> Syncing Live Status...</div>`;

    // stop any earlier live listener so updates never double up
    if (trackUnsub) { try { trackUnsub(); } catch (e) {} trackUnsub = null; }

    const showOrder = (order) => {
        trackScreen.dataset.loaded = '1';
        handleOrderUpdate(order, docId);     // credits coins once on Delivered, clears the banner when finished
        trackScreen.innerHTML = trackingHTML(order);
    };
    const fallback = () => {
        trackScreen.innerHTML = `<div style="padding:20px; color:#fff;"><div style="display:flex; justify-content:space-between; margin-bottom:20px;"><i class="fa-solid fa-arrow-left" style="font-size:24px; cursor:pointer;" onclick="document.getElementById('live-tracking-screen').style.display='none'"></i><span style="color:var(--z-gold); font-weight:800;">Order ${esc(orderId)}</span><span></span></div>Your order is placed.<br><small style="color:#888;">Live status is taking longer than usual. This screen updates by itself as soon as the restaurant responds.</small></div>`;
    };

    // If nothing arrives for 8 seconds, show a calm message instead of an endless spinner (the live listener stays on)
    setTimeout(() => { if (!trackScreen.dataset.loaded) fallback(); }, 8000);

    if (window.db && window.fbOnSnapshot) {
        try {
            if (docId && window.fbDoc) {
                // direct, private lookup by the order's own ID
                trackUnsub = window.fbOnSnapshot(window.fbDoc(window.db, "orders", docId), (snap) => {
                    if (snap.exists()) showOrder(snap.data());
                }, (err) => { console.error("Tracking error:", err); fallback(); });
            } else {
                // older orders placed before this update: look up by order number
                const q = window.fbQuery(window.fbCollection(window.db, "orders"), window.fbWhere("orderId", "==", orderId));
                trackUnsub = window.fbOnSnapshot(q, (snapshot) => {
                    if (!snapshot.empty) showOrder(snapshot.docs[0].data());
                }, (err) => { console.error("Tracking error:", err); fallback(); });
            }
        } catch (e) { console.error(e); fallback(); }
    } else {
        // Fallback if Firebase hasn't loaded yet
        fallback();
    }
};

// 📄 Page navigation (right-slide pages + bottom bar highlight)
const SLIDE_PAGES = ['dining-page', 'cart-page', 'login-page'];
function syncNav() {
    const open = SLIDE_PAGES.find(id => { const el = document.getElementById(id); return el && el.classList.contains('open'); });
    const idx = open === 'dining-page' ? 1 : open === 'cart-page' ? 2 : 0;
    document.querySelectorAll('.z-nav-item').forEach((el, i) => el.classList.toggle('active', i === idx));
    document.body.classList.toggle('page-open', !!open);
}

window.openPage = function(id) {
    if (id === 'home-page') {
        SLIDE_PAGES.forEach(p => closePage(p));
        return;
    }
    if (id === 'cart-page') {
        if (!Auth.user) { 
            if(typeof UI !== 'undefined' && UI.showToast) {
                UI.showToast("Login required to view cart!", "error"); 
            }
            return openPage('login-page'); 
        }
        renderCartSheet(); 
    }
    const p = document.getElementById(id);
    if (p) { 
        p.style.display = 'block'; 
        setTimeout(() => { p.classList.add('open'); syncNav(); }, 10); 
    }
};

window.closePage = function(id) {
    const p = document.getElementById(id);
    if (p) { 
        p.classList.remove('open'); 
        setTimeout(() => p.style.display = 'none', 300); 
    }
    syncNav();
};

// 👨‍👩‍👧‍👦 DINING RESERVATION SYSTEM (WITH FIREBASE & STATUS PENDING)
window.updateGuests = function(v) {
    tableGuests += v;
    if (tableGuests < 1) tableGuests = 1;
    if (tableGuests > 12) { tableGuests = 12; toast('For more than 12 guests please call the restaurant.', 'error'); }
    
    const gc = document.getElementById('guest-count');
    if (gc) {
        gc.innerText = `${tableGuests} Guests`;
    }
};

window.reserveTable = async function(btnArg) {
    if (!Auth.user) { 
        if(typeof UI !== 'undefined' && UI.showToast) UI.showToast("Login required for reservation!", "error"); 
        return openPage('login-page'); 
    }
    
    const timeInput = document.querySelector('input[type="time"]');
    const time = timeInput ? timeInput.value : "19:30";
    if (!/^\d{2}:\d{2}$/.test(time)) { toast("Please choose a time slot.", "error"); return; }
    // the booking is for today: the slot must still be ahead of us
    const now = new Date();
    const [hh, mm] = time.split(':').map(Number);
    if (hh * 60 + mm <= now.getHours() * 60 + now.getMinutes()) { toast("Please choose a time later than now.", "error"); return; }
    const resId = 'RES' + Math.floor(Math.random() * 90000 + 10000);
    
    // UI Feedback immediately
    const btn = (btnArg && btnArg.nodeType === 1) ? btnArg : (window.event && window.event.currentTarget);
    const originalText = btn ? btn.innerHTML : '';
    if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Reserving...';
        btn.disabled = true;
    }

    try {
        let docId = null;
        if (window.db && window.fbDoc && window.fbSetDoc) {
            const ref = window.fbDoc(window.fbCollection(window.db, "reservations"));
            docId = ref.id;
            await window.fbSetDoc(ref, {
                reservationId: resId,
                customer: Auth.user,
                phone: Auth.phone,
                guests: tableGuests,
                time: time,
                status: 'Pending',
                timestamp: window.fbServerTimestamp()
            });
        } else if (window.db && window.fbAddDoc) {
            const ref = await window.fbAddDoc(window.fbCollection(window.db, "reservations"), {
                reservationId: resId,
                customer: Auth.user,
                phone: Auth.phone,
                guests: tableGuests,
                time: time,
                status: 'Pending',
                timestamp: window.fbServerTimestamp()
            });
            docId = ref.id;
        }
        
        notifyAdmin('reservation', docId);     // non-blocking: rings the admin phone

        // Save to local storage to show status
        localStorage.setItem('kavya_dining_status', JSON.stringify({ id: resId, docId: docId, guests: tableGuests, time: time, status: 'Pending Confirmation ⏳', state: 'Pending', note: '' }));
        window.checkDiningStatus();
        watchReservation();
        
        if(typeof UI !== 'undefined' && UI.showToast) UI.showToast("Table request sent! Awaiting Admin approval.");
    } catch(e) {
        console.error("Reservation Error:", e);
        if(typeof UI !== 'undefined' && UI.showToast) UI.showToast("Network error. Could not book table.", "error");
    } finally {
        if (btn) {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    }
};

// Live reservation status: the customer sees Confirmed / Declined (and the restaurant's note)
let resUnsub = null;
function watchReservation() {
    let res = null;
    try { res = JSON.parse(localStorage.getItem('kavya_dining_status') || 'null'); } catch (e) {}
    if (!res || !res.docId || !window.db || !window.fbDoc || !window.fbOnSnapshot) return;
    if (res.state === 'Confirmed' || res.state === 'Cancelled') return;
    if (resUnsub) { try { resUnsub(); } catch (e) {} resUnsub = null; }
    resUnsub = window.fbOnSnapshot(window.fbDoc(window.db, 'reservations', res.docId), (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        let cur = null;
        try { cur = JSON.parse(localStorage.getItem('kavya_dining_status') || 'null'); } catch (e) {}
        if (!cur || cur.docId !== res.docId) return;
        if (d.status === cur.state && (d.adminNote || '') === (cur.note || '')) return;
        cur.state = d.status;
        cur.note = d.adminNote || '';
        cur.status = d.status === 'Confirmed' ? 'Table Confirmed ✅' : d.status === 'Cancelled' ? 'Request Declined ❌' : 'Pending Confirmation ⏳';
        localStorage.setItem('kavya_dining_status', JSON.stringify(cur));
        checkDiningStatus();
        toast(cur.status);
        if (d.status !== 'Pending' && resUnsub) { try { resUnsub(); } catch (e) {} resUnsub = null; }
    }, () => {});
}

window.checkDiningStatus = function() {
    const resStr = localStorage.getItem('kavya_dining_status');
    const diningBody = document.querySelector('.z-dining-body');
    
    if (resStr && diningBody) {
        const res = JSON.parse(resStr);
        const finished = res.state === 'Confirmed' || res.state === 'Cancelled';
        const statusColor = res.state === 'Confirmed' ? 'var(--z-green)' : res.state === 'Cancelled' ? 'var(--z-red)' : 'var(--z-neon)';
        const helper = res.state === 'Confirmed' ? 'See you soon at Kavya!' : res.state === 'Cancelled' ? 'Sorry, we could not take this booking. Please try another time.' : 'We will notify you once confirmed by the restaurant.';
        // Replace the booking form with a status card
        diningBody.innerHTML = `
            <h4 class="z-section-title" style="padding: 20px;">Your Reservation</h4>
            <div class="z-card" style="margin: 0 20px; background: rgba(212,175,55,0.1); border: 1px dashed var(--z-gold);">
                <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
                    <span style="color:#888; font-size:12px;">Booking ID</span>
                    <span style="color:#fff; font-weight:800;">${esc(res.id)}</span>
                </div>
                <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
                    <span style="color:#888; font-size:12px;">Guests & Time</span>
                    <span style="color:#fff; font-weight:800;">${esc(res.guests)} Guests at ${esc(res.time)}</span>
                </div>
                <div style="margin-top:20px; padding:15px; background:#111; border-radius:12px; text-align:center;">
                    <h3 style="color:${statusColor}; margin:0; font-size:16px;">${esc(res.status)}</h3>
                    <p style="color:#888; font-size:12px; margin-top:5px;">${esc(helper)}</p>
                    ${res.note ? `<p style="color:var(--z-gold); font-size:13px; font-weight:700; margin-top:8px;">“${esc(res.note)}”</p>` : ''}
                </div>
                <button class="z-input mt-20" style="background:#222; border:none; font-weight:800; cursor:pointer;" onclick="cancelReservation()">${finished ? 'Book Another Table' : 'Cancel Request'}</button>
            </div>
        `;
    }
};

window.cancelReservation = async function() {
    // If the request is still pending, let the restaurant know it was cancelled
    try {
        const res = JSON.parse(localStorage.getItem('kavya_dining_status') || 'null');
        if (res && res.docId && res.state === 'Pending' && window.db && window.fbUpdateDoc && window.fbDoc) {
            await window.fbUpdateDoc(window.fbDoc(window.db, 'reservations', res.docId), { status: 'Cancelled' });
        }
    } catch (e) { console.error("Cancel sync error:", e); }
    localStorage.removeItem('kavya_dining_status');
    if(typeof UI !== 'undefined' && UI.showToast) UI.showToast("Reservation request cancelled.");
    location.reload(); // Reload to show the booking form again
};

function renderAuthPage() {
    const c = document.getElementById('auth-container');
    if (!c) return;
    
    if (Auth.user) {
        const progress = Math.min((Auth.coins/500)*100, 100);
        c.innerHTML = `
            <div style="text-align:center;">
                <div style="width:110px; height:110px; margin:0 auto 15px; position:relative;">
                    <img src="${esc(Auth.profilePic)}" style="width:100%; height:100%; border-radius:50%; object-fit:cover; border:3px solid var(--z-neon);">
                </div>
                <h3 style="color:#fff; font-size:22px; font-weight:800;">${esc(Auth.user)}</h3>
                <p style="color:#888; font-size:13px; font-weight:600;">+91 ${esc(Auth.phone)}</p>
                
                <div style="background:linear-gradient(145deg, #111, #1a1a1a); border:1px solid #333; border-radius:24px; padding:25px; text-align:left; margin-top:25px; box-shadow:0 15px 35px rgba(0,0,0,0.6);">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <h4 style="color:var(--z-gold); margin:0; font-size:18px;"><i class="fa-solid fa-coins"></i> DineCoins</h4>
                        <span style="font-size:28px; color:var(--z-neon); font-weight:900;">${Auth.coins}</span>
                    </div>
                    <div style="background:#000; border-radius:10px; height:12px; width:100%; overflow:hidden; margin:18px 0 8px; border:1px solid #222;">
                        <div style="background:linear-gradient(90deg, var(--z-red), var(--z-neon)); height:100%; width:${progress}%"></div>
                    </div>
                    <p style="font-size:12px; color:#888; font-weight:600;">Reach 500 Coins for a FREE VIP Biryani!</p>
                </div>
                
                <button class="z-primary-btn mt-25" style="background:#1a1a1a; border:1px solid #333; color:#fff;" onclick="Auth.logout()">Logout Safely</button>
            </div>`;
    } else {
        c.innerHTML = `
            <div style="text-align:center; margin-bottom:50px; margin-top:30px;">
                <h1 class="z-brand-3d">KAVYA</h1>
                <p style="color:var(--z-neon); font-size:14px; font-weight:800; letter-spacing:2px; margin-top:5px;">VIP LOGIN REQUIRED</p>
            </div>
            <input type="text" id="user-name" class="z-input" placeholder="Enter Full Name">
            <input type="tel" id="user-phone" class="z-input" placeholder="Enter 10-Digit Mobile" maxlength="10">
            <button class="z-gold-btn mt-15" onclick="Auth.login(document.getElementById('user-name').value, document.getElementById('user-phone').value)">Authenticate & Enter</button>
        `;
    }
        }
