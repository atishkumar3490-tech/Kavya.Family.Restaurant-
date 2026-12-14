// Copies the alarm sound and Firebase config into the generated Android project.
// Safe to run many times. Runs automatically from  npm run android:sync
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const androidApp = path.join(root, 'android', 'app');
if (!fs.existsSync(androidApp)) { console.error('android/ folder not found. Run "npm run android:add" first.'); process.exit(1); }

// 1) alarm sound -> res/raw/alarm.wav  (the push uses sound "alarm", the channel uses "alarm.wav")
const raw = path.join(androidApp, 'src', 'main', 'res', 'raw');
fs.mkdirSync(raw, { recursive: true });
fs.copyFileSync(path.join(root, 'native', 'alarm.wav'), path.join(raw, 'alarm.wav'));
console.log('alarm sound installed: android/app/src/main/res/raw/alarm.wav');

// 2) Firebase Android config (downloaded from the Firebase console, see APK_SETUP_STEPS.md)
const gs = path.join(root, 'google-services.json');
if (fs.existsSync(gs)) {
    fs.copyFileSync(gs, path.join(androidApp, 'google-services.json'));
    console.log('google-services.json copied into android/app/');
} else {
    console.warn('\n  MISSING google-services.json in the project root. Push notifications will NOT work without it.\n');
}
