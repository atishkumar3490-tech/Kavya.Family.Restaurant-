// Builds ./www for Capacitor: the admin panel becomes the app's start page (www/index.html).
// Run through:  npm run android:sync   (or  npm run www)
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

// where the Vercel functions live (the APK is not served from Vercel, so it needs the full address)
const apiBase = String(process.env.KAVYA_API_BASE || (pkg.kavya && pkg.kavya.apiBase) || '').replace(/\/+$/, '');
if (!/^https:\/\/.+/.test(apiBase) || /YOUR-SITE/.test(apiBase)) {
    console.warn('\n  WARNING: set your real Vercel address in package.json ("kavya" -> "apiBase"),');
    console.warn('  or run with KAVYA_API_BASE=https://your-site.vercel.app. Until then "Send test push" in the app will not work.\n');
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

let html = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
if (!html.includes("API_BASE: ''")) throw new Error("admin.html: API_BASE placeholder not found");
html = html.replace("API_BASE: ''", `API_BASE: ${JSON.stringify(apiBase)}`);
fs.writeFileSync(path.join(out, 'index.html'), html);

['data.js', 'admin-manifest.json', 'icon-192.png', 'icon-512.png'].forEach((f) => {
    const src = path.join(root, f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(out, f));
});
// the logo (uploaded later by the owner); pages fall back to a gold emblem when it is missing
const logo = path.join(root, 'images', 'logo.png');
if (fs.existsSync(logo)) { fs.mkdirSync(path.join(out, 'images'), { recursive: true }); fs.copyFileSync(logo, path.join(out, 'images', 'logo.png')); }
console.log('www/ ready (admin.html -> www/index.html, API base: ' + (apiBase || 'none') + ')');
