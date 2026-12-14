# Kavya Admin Android App (APK) with background alarms

What you get: an Android app that opens the admin panel and **rings an alarm for every new food order and table reservation, even when the app is closed and the phone is locked**.

How it works:

1. A customer places an order or books a table (storefront `app.js`).
2. The storefront calls `POST /api/notify-admin` (fire-and-forget, the customer is never affected if it fails).
3. The Vercel function `api/notify-admin.js` checks the order really exists in Firestore, then sends a high-priority Firebase Cloud Messaging (FCM) push to every phone saved in the Firestore collection `admin_devices`.
4. The phone plays the `alarm` sound on the `kavya_urgent_alarm` notification channel.

Each phone is saved into `admin_devices` when the admin signs in inside the app, and removed again when the admin signs out.

---

## Part 1 - Firebase (one time)

1. Firebase Console > **Project settings** (gear icon) > **General** > **Your apps** > **Add app** > Android.
   - Android package name: `in.kavya.admin` (must match `capacitor.config.json`)
   - App nickname: Kavya Admin. Skip the SHA-1 for now.
2. **Download `google-services.json`** and put it in the **root of this project** (next to `package.json`). It is git-ignored on purpose.
3. Firebase Console > **Project settings** > **Service accounts** > **Generate new private key** > download the JSON file. Keep it secret. Never commit it.
4. Firebase Console > **Project settings** > **Cloud Messaging**: make sure **Firebase Cloud Messaging API (V1)** shows *Enabled*.
5. Firebase Console > **Firestore Database** > **Rules**: add this block **inside** your existing rules (I did not change your rules), then **Publish**. Without it the phone cannot be saved.

   ```
   match /admin_devices/{token} {
     allow read, write: if isAdmin();
   }
   ```

   `isAdmin()` is the helper from the rules in this repo (admin email check). Also add this to the `orders` / `reservations` rules only if you have not already done so for the previous PR: the order now has `deliveryOtp`, `couponCode`, `couponDiscount` fields.

## Part 2 - Vercel (one time)

Vercel Dashboard > your project > **Settings** > **Environment Variables**. Add for **Production** (and Preview if you use it):

| Name | Value |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT_JSON` | The **entire contents** of the service-account JSON from Part 1 step 3, pasted as one value (starts with `{"type":"service_account"`). |
| `ADMIN_EMAIL` | *(optional)* The admin login email. Default is `kavyafamilyrestaurantpatna@gmail.com`. Only this account can use the "Send test push" button. |

Then **Deployments > latest > Redeploy** (env vars only apply to new deployments).
Vercel installs `firebase-admin` automatically from `package.json`; there is no build step.

Quick check after the redeploy: open `https://YOUR-SITE.vercel.app/api/notify-admin` in a browser. Seeing `{"ok":false,"error":"POST only"}` means the function is live.

## Part 3 - Build the Android app (on your computer)

Needs: **Node.js 18+**, **JDK 17**, **Android Studio** (installs the Android SDK). Run in the project folder:

```bash
# 1. put your real Vercel address in package.json -> "kavya" -> "apiBase"
#    e.g. "apiBase": "https://kavya-restaurant.vercel.app"

# 2. install everything
npm install

# 3. create the Android project (first time only)
npm run android:add

# 4. build the web files, copy them + google-services.json + alarm sound into Android
npm run android:sync

# 5a. easiest: open Android Studio, then  Build > Build Bundle(s) / APK(s) > Build APK(s)
npm run android:open

# 5b. or build from the command line (Windows: use  gradlew.bat assembleDebug )
npm run android:apk
```

The APK is created here: `android/app/build/outputs/apk/debug/app-debug.apk`
Copy it to the phone (WhatsApp / USB / Drive) and install it (allow "Install unknown apps" once).

**Whenever `admin.html` changes**, run `npm run android:sync` and build the APK again (the app contains its own copy of the admin page).

## Part 4 - First start on the phone

1. Open **Kavya Admin**, sign in with the admin email and password.
2. Tap **Allow** on the notification permission.
3. Go to **Settings** tab > **Phone alerts**. It should say *Ready: this phone will ring...*
4. Tap **Test Alarm Sound** (plays the in-app alarm now).
5. Tap **Send test push in 10 seconds**, then immediately **lock the phone** (or press Home). After 10 seconds the phone should ring for about 10 seconds.
6. Place a real test order from the website. The phone should ring.

## Keep the alarms reliable (Android settings)

- Settings > Apps > Kavya Admin > **Battery** > *Unrestricted* (some brands: Xiaomi "Autostart", Oppo/Vivo "Allow background activity").
- Settings > Apps > Kavya Admin > **Notifications** > *Urgent order & table alarms* must be on, sound *alarm*, importance *Urgent*.
- Allow the channel to bypass **Do Not Disturb** if you use DND at night.
- Keep the phone's volume (Ring / Notification) turned up.
- If you ever change the alarm sound file, **uninstall and reinstall** the app: Android keeps the sound of an existing channel.

## Good to know

- The alarm sound is `native/alarm.wav` (10 seconds). It plays once per notification (a normal Android notification cannot loop forever). When the app is open the original in-page alarm keeps ringing until you tap Stop.
- Email login is required (PIN mode cannot save the phone, because Firestore rules need a signed-in admin).
- Each order or reservation can ring only once, and only if it is new (under 15 minutes old) and still waiting. The notification text is built on the server from the real order, so nobody can send fake alerts through the API.
- Several phones can be signed in at once; all of them ring.
- `google-services.json`, the service-account file and `android/` are git-ignored.

## Troubleshooting

| Problem | Fix |
|---|---|
| Status says *Push registration failed* | `google-services.json` missing or wrong package name. Put the right file in the project root, run `npm run android:sync`, rebuild. |
| Status says *Could not save this phone* | The `admin_devices` rule from Part 1 step 5 is not published. |
| Test push says *No phone registered yet* | Open the Android app and sign in first. |
| Test push says *Test failed: 500* | `FIREBASE_SERVICE_ACCOUNT_JSON` is missing or invalid in Vercel (check Vercel > Logs), then redeploy. |
| Test push says *Test failed: 403* | You are not signed in with the `ADMIN_EMAIL` account. |
| Orders do not ring but the test does | `/api/notify-admin` is not reached from the storefront: open the browser console on an order and look for a failing request. |
| Notification arrives but is silent | Notification channel sound/volume/DND settings (see above), or the sound file was not installed: rerun `npm run android:sync`. |
