/* ==========================================================
   DATA.JS - Enterprise Admin Settings & Master Database
   ----------------------------------------------------------
   PHOTOS: every dish uses  images/<dish id>.jpg  automatically.
   Example: Paneer Butter Masala (id 'p1')  ->  images/p1.jpg
   Until that file exists the dish shows a clean placeholder with
   its own name (never a wrong photo).
   To use a different link/file for one dish, add  img: 'your-link'
   to that dish line.
   SPICE: needsSpice:true shows the 🟢 Mild / 🟡 Medium / 🔴 Extra Spicy
   selector. Breads, rice, rolls, biryani, dals, noodles and fried rice
   are OFF on purpose.
   ========================================================== */

// 👑 ADMIN SETTINGS
const APP_CONFIG = {
    restaurant_name: "Kavya Family Restaurant",
    upi_id: 'merchant@upi',       // <--- ENTER YOUR UPI ID HERE (payments will not reach you until you change this)
    gst_rate: 0.05,
    admin_phone: '+917484858881',
    instagram_url: 'https://www.instagram.com/kavyafamilyrestaurant?stkn=MWNxZ3hjMzR1eGJ0eQ==',
    order_tracking_enabled: true,

    // 🚚 DELIVERY RULES (profit-safe)
    min_delivery_order: 199,       // below this: Pickup / Dine-in only
    delivery_fee: 30,              // flat fee for food subtotal 199 - 498
    free_delivery_threshold: 499,  // FREE delivery from this food subtotal

    // 🪙 KAVYA COINS (1 coin = Rs 1)
    coin_earn_rate: 0.03,          // 3% of food subtotal, credited only after the order is Delivered
    coin_redeem_min_subtotal: 299, // coins can be used only on food subtotal of Rs 299+
    coin_redeem_max_pct: 0.10,     // max 10% of food subtotal ...
    coin_redeem_max_amount: 50,    // ... and never more than Rs 50 (whichever is lower)

    // 🎟️ COUPONS (a coupon and coins can never be used together)
    bulk_coupon_code: 'KAVYA15',
    bulk_coupon_min_subtotal: 2000,
    bulk_coupon_percent: 0.15,
    bulk_coupon_max_discount: 300,

    // 🏪 SHOP HOURS (used only when the owner turns on "Auto-Close Outside Shop Hours" in Admin > Settings)
    shop_open_hour: 11,            // 11:00 AM
    shop_close_hour: 23,           // 11:00 PM

    // 🪑 TABLE QR (tables 1..N)
    table_count: 15,

    // 🛵 KAVYA RIDER APP (delivery.html): the rider signs in with this Firebase Auth email + password
    rider_email: 'rider.kavyafamilyrestaurant@gmail.com',

    // 🖼️ BRAND LOGO: upload your logo as images/logo.png. Until then a styled "Kavya" emblem is shown automatically.
    logo_path: 'images/logo.png'
};

// 📂 HORIZONTAL MENU ICONS (emoji icons always match; add img:'...' to use a photo instead)
const categories = [
    { id: 'All',       name: 'All',                emoji: '🍽️' },
    { id: 'Biryani',   name: 'Biryani',            emoji: '🍛' },
    { id: 'Rolls',     name: 'Rolls',              emoji: '🌯' },
    { id: 'Chinese',   name: 'Chowmein & Chilli',  emoji: '🍜' },
    { id: 'Starters',  name: 'Starters',           emoji: '🍢' },
    { id: 'Chicken',   name: 'Chicken',            emoji: '🍗' },
    { id: 'Kebab',     name: 'Kebab',              emoji: '🍖' },
    { id: 'Veg',       name: 'Paneer & Veg',       emoji: '🧀' },
    { id: 'Veg Curry', name: 'Mushroom',           emoji: '🍄' },
    { id: 'Dal',       name: 'Dal',                emoji: '🥣' },
    { id: 'RotiRice',  name: 'Roti & Rice',        emoji: '🫓' }
];

// 🍔 FULL ENTERPRISE MENU DATABASE (prices and variants unchanged)
const menuItems = [

    // ---------- BIRYANI (no spice selector) ----------
    { id: 'bir1', category: 'Biryani', name: 'Special Chicken Biryani', price: 180, strikePrice: 220, veg: false, needsSpice: false, variants: [{ size: 'Full', price: 180 }], meta: '⚡ 20 mins', rating: '4.9' },
    { id: 'bir2', category: 'Biryani', name: 'Special Leg Biryani', price: 200, strikePrice: 250, veg: false, needsSpice: false, variants: [{ size: 'Full', price: 200 }], meta: '⚡ 20 mins | Includes 1 Pc Chicken Leg, Raita, and Aloo', rating: '4.8' },
    { id: 'bir3', category: 'Biryani', name: 'Veg Biryani', price: 140, strikePrice: 180, veg: true, needsSpice: false, variants: [{ size: 'Full', price: 140 }], meta: '⚡ 15-20 mins', rating: '4.6' },
    { id: 'bir4', category: 'Biryani', name: 'Egg Biryani', price: 120, strikePrice: 150, veg: false, needsSpice: false, img: 'images/bir3.jpg', variants: [{ size: 'Full', price: 120 }], meta: '⚡ 15-20 mins', rating: '4.5' },

    // ---------- ROLLS (no spice selector) ----------
    { id: 'rl1', category: 'Rolls', name: 'Double Egg Double Chicken Roll', price: 120, strikePrice: 150, veg: false, needsSpice: false, variants: [{ size: '1 Pc', price: 120 }], meta: '⚡ 10-15 mins | Heavy', rating: '4.9' },
    { id: 'rl2', category: 'Rolls', name: 'Chicken Cheese Egg Roll', price: 140, strikePrice: 170, veg: false, needsSpice: false, variants: [{ size: '1 Pc', price: 140 }], meta: '⚡ 15 mins', rating: '4.8' },
    { id: 'rl3', category: 'Rolls', name: 'Double Egg Chicken Roll', price: 100, strikePrice: 130, veg: false, needsSpice: false, variants: [{ size: '1 Pc', price: 100 }], meta: '⚡ 10 mins', rating: '4.7' },
    { id: 'rl4', category: 'Rolls', name: 'Single Egg Chicken Roll', price: 90, strikePrice: 110, veg: false, needsSpice: false, variants: [{ size: '1 Pc', price: 90 }], meta: '⚡ 10 mins', rating: '4.6' },
    { id: 'rl5', category: 'Rolls', name: 'Plain Chicken Roll', price: 80, strikePrice: 100, veg: false, needsSpice: false, variants: [{ size: '1 Pc', price: 80 }], meta: '⚡ 10 mins', rating: '4.5' },
    { id: 'rl6', category: 'Rolls', name: 'Double Egg Paneer Roll', price: 90, strikePrice: 110, veg: false, needsSpice: false, variants: [{ size: '1 Pc', price: 90 }], meta: '⚡ 10 mins', rating: '4.8' },
    { id: 'rl7', category: 'Rolls', name: 'Single Egg Paneer Roll', price: 80, strikePrice: 100, veg: false, needsSpice: false, variants: [{ size: '1 Pc', price: 80 }], meta: '⚡ 10 mins', rating: '4.6' },
    { id: 'rl8', category: 'Rolls', name: 'Paneer Roll', price: 70, strikePrice: 90, veg: true, needsSpice: false, variants: [{ size: '1 Pc', price: 70 }], meta: '⚡ 10 mins', rating: '4.7' },
    { id: 'rl9', category: 'Rolls', name: 'Double Egg Roll', price: 70, strikePrice: 90, veg: false, needsSpice: false, variants: [{ size: '1 Pc', price: 70 }], meta: '⚡ 10 mins', rating: '4.5' },
    { id: 'rl10', category: 'Rolls', name: 'Single Egg Roll', price: 60, strikePrice: 80, veg: false, needsSpice: false, variants: [{ size: '1 Pc', price: 60 }], meta: '⚡ 10 mins', rating: '4.4' },
    { id: 'rl11', category: 'Rolls', name: 'Veg Roll', price: 50, strikePrice: 70, veg: true, needsSpice: false, variants: [{ size: '1 Pc', price: 50 }], meta: '⚡ 10 mins', rating: '4.3' },
    { id: 'rl12', category: 'Rolls', name: 'Manchurian Roll', price: 70, strikePrice: 90, veg: true, needsSpice: false, variants: [{ size: '1 Pc', price: 70 }], meta: '⚡ 10 mins', rating: '4.5' },
    { id: 'rl13', category: 'Rolls', name: 'Chicken Chilli Egg Roll', price: 120, strikePrice: 150, veg: false, needsSpice: false, img: 'images/rl3.jpg', variants: [{ size: '1 Pc', price: 120 }], meta: '⚡ 15 mins', rating: '4.6' },
    { id: 'rl14', category: 'Rolls', name: 'Cheese Egg Roll', price: 100, strikePrice: 130, veg: false, needsSpice: false, img: 'images/rl2.jpg', variants: [{ size: '1 Pc', price: 100 }], meta: '⚡ 10-15 mins', rating: '4.6' },

    // ---------- CHOWMEIN (no spice selector) ----------
    { id: 'chw1', category: 'Chinese', name: 'Chicken Chowmein', price: 100, strikePrice: 130, veg: false, needsSpice: false, variants: [{ size: 'Half', price: 100 }, { size: 'Full', price: 200 }], meta: '⚡ Wok Tossed', rating: '4.8' },
    { id: 'chw2', category: 'Chinese', name: 'Mix Non-Veg Chowmein', price: 120, strikePrice: 150, veg: false, needsSpice: false, variants: [{ size: 'Half', price: 120 }, { size: 'Full', price: 240 }], meta: '⚡ Loaded with Egg & Chicken', rating: '4.9' },
    { id: 'chw3', category: 'Chinese', name: 'Egg Chowmein', price: 70, strikePrice: 100, veg: false, needsSpice: false, variants: [{ size: 'Half', price: 70 }, { size: 'Full', price: 140 }], meta: '⚡ Street Style', rating: '4.6' },
    { id: 'chw4', category: 'Chinese', name: 'Paneer Chowmein', price: 80, strikePrice: 110, veg: true, needsSpice: false, variants: [{ size: 'Half', price: 80 }, { size: 'Full', price: 160 }], meta: '⚡ Wok Tossed', rating: '4.7' },
    { id: 'chw5', category: 'Chinese', name: 'Veg Chowmein', price: 60, strikePrice: 80, veg: true, needsSpice: false, variants: [{ size: 'Half', price: 60 }, { size: 'Full', price: 120 }], meta: '⚡ Classic', rating: '4.5' },

    // ---------- CHILLI & MANCHURIAN (spice selector ON) ----------
    { id: 'chl1', category: 'Chinese', name: 'Chicken Chilli Boneless', price: 110, strikePrice: 150, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 110 }, { size: 'Full', price: 200 }], meta: '⚡ Sweet & Spicy', rating: '4.8' },
    { id: 'chl2', category: 'Chinese', name: 'Chicken Chilli Bone', price: 110, strikePrice: 150, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 110 }, { size: 'Full', price: 200 }], meta: '⚡ Desi Chinese', rating: '4.6' },
    { id: 'chl3', category: 'Chinese', name: 'Paneer Chilli', price: 100, strikePrice: 130, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 100 }, { size: 'Full', price: 190 }], meta: '⚡ Chef Special', rating: '4.7' },
    { id: 'chl4', category: 'Chinese', name: 'Mushroom Chilli', price: 120, strikePrice: 150, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 120 }, { size: 'Full', price: 220 }], meta: '⚡ Crispy Fried', rating: '4.6' },
    { id: 'chl5', category: 'Chinese', name: 'Manchurian', price: 70, strikePrice: 100, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 70 }, { size: 'Full', price: 140 }], meta: '⚡ Tangy Gravy', rating: '4.5' },

    // ---------- FRIED RICE (no spice selector) ----------
    { id: 'fr1', category: 'Chinese', name: 'Chicken Fried Rice', price: 100, strikePrice: 140, veg: false, needsSpice: false, variants: [{ size: 'Half', price: 100 }, { size: 'Full', price: 200 }], meta: '⚡ Wok Tossed', rating: '4.8' },
    { id: 'fr2', category: 'Chinese', name: 'Mix Non-Veg Fried Rice', price: 120, strikePrice: 160, veg: false, needsSpice: false, variants: [{ size: 'Half', price: 120 }, { size: 'Full', price: 200 }], meta: '⚡ Loaded', rating: '4.9' },
    { id: 'fr3', category: 'Chinese', name: 'Egg Fried Rice', price: 100, strikePrice: 130, veg: false, needsSpice: false, variants: [{ size: 'Half', price: 100 }, { size: 'Full', price: 180 }], meta: '⚡ Quick Bite', rating: '4.6' },
    { id: 'fr4', category: 'Chinese', name: 'Paneer Fried Rice', price: 90, strikePrice: 120, veg: true, needsSpice: false, variants: [{ size: 'Half', price: 90 }, { size: 'Full', price: 180 }], meta: '⚡ Soft Paneer Chunks', rating: '4.7' },
    { id: 'fr5', category: 'Chinese', name: 'Mix Veg Fried Rice', price: 100, strikePrice: 130, veg: true, needsSpice: false, variants: [{ size: 'Half', price: 100 }, { size: 'Full', price: 200 }], meta: '⚡ Healthy', rating: '4.5' },
    { id: 'fr6', category: 'Chinese', name: 'Veg Fried Rice', price: 80, strikePrice: 110, veg: true, needsSpice: false, variants: [{ size: 'Half', price: 80 }, { size: 'Full', price: 160 }], meta: '⚡ Classic', rating: '4.4' },

    // ---------- STARTERS ----------
    { id: 'st1', category: 'Starters', name: 'Chicken Lollipop', price: 260, strikePrice: 320, veg: false, needsSpice: true, variants: [{ size: '6 Pcs', price: 260 }], meta: '⚡ Deep Fried Crispy', rating: '4.9' },
    { id: 'st2', category: 'Starters', name: 'Chicken Chilli Dry', price: 260, strikePrice: 300, veg: false, needsSpice: true, variants: [{ size: 'Full', price: 260 }], meta: '⚡ Perfect Snack', rating: '4.8' },
    { id: 'st3', category: 'Starters', name: 'Baby Corn', price: 200, strikePrice: 240, veg: true, needsSpice: true, variants: [{ size: 'Full', price: 200 }], meta: '⚡ Crispy', rating: '4.6' },
    { id: 'st4', category: 'Starters', name: 'Paneer Pakora', price: 140, strikePrice: 180, veg: true, needsSpice: false, variants: [{ size: 'Full', price: 140 }], meta: '⚡ Indian Classic', rating: '4.7' },
    { id: 'st5', category: 'Starters', name: 'Paneer Chilli Dry', price: 210, strikePrice: 250, veg: true, needsSpice: true, variants: [{ size: 'Full', price: 210 }], meta: '⚡ Spicy Tossed', rating: '4.8' },
    { id: 'st6', category: 'Starters', name: 'Mushroom Chilli Dry', price: 250, strikePrice: 290, veg: true, needsSpice: true, variants: [{ size: 'Full', price: 250 }], meta: '⚡ Wok Tossed', rating: '4.7' },
    { id: 'st7', category: 'Starters', name: 'Paneer Tikka (Starter)', price: 240, strikePrice: 280, veg: true, needsSpice: true, variants: [{ size: 'Full', price: 240 }], meta: '⚡ Tandoor Grilled', rating: '4.8' },

    // ---------- DAL (no spice selector) ----------
    { id: 'dl1', category: 'Dal', name: 'Dal Makhani', price: 200, strikePrice: 240, veg: true, needsSpice: false, variants: [{ size: 'Full', price: 200 }], meta: '⚡ Creamy & Rich', rating: '4.9' },
    { id: 'dl2', category: 'Dal', name: 'Punjabi Dal', price: 160, strikePrice: 190, veg: true, needsSpice: false, variants: [{ size: 'Full', price: 160 }], meta: '⚡ Authentic Dhaba Style', rating: '4.7' },
    { id: 'dl3', category: 'Dal', name: 'Dal Tadka', price: 120, strikePrice: 150, veg: true, needsSpice: false, variants: [{ size: 'Full', price: 120 }], meta: '⚡ Desi Ghee Tadka', rating: '4.6' },
    { id: 'dl4', category: 'Dal', name: 'Dal Butter Fry', price: 120, strikePrice: 150, veg: true, needsSpice: false, variants: [{ size: 'Full', price: 120 }], meta: '⚡ Amul Butter Roasted', rating: '4.5' },
    { id: 'dl5', category: 'Dal', name: 'Dal Fry', price: 100, strikePrice: 130, veg: true, needsSpice: false, variants: [{ size: 'Full', price: 100 }], meta: '⚡ Simple & Tasty', rating: '4.4' },
    { id: 'dl6', category: 'Dal', name: 'Plain Dal', price: 80, strikePrice: 100, veg: true, needsSpice: false, variants: [{ size: 'Full', price: 80 }], meta: '⚡ Homestyle', rating: '4.2' },

    // ---------- CHICKEN CURRY (spice selector ON) ----------
    { id: 'c1', category: 'Chicken', name: 'Chicken Curry', price: 160, strikePrice: 220, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 160 }, { size: 'Full', price: 280 }], meta: '⚡ 20 mins', rating: '4.5' },
    { id: 'c2', category: 'Chicken', name: 'Chicken Karahi', price: 180, strikePrice: 240, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 180 }, { size: 'Full', price: 330 }], meta: '⚡ 25 mins', rating: '4.6' },
    { id: 'c3', category: 'Chicken', name: 'Chicken Do Pyaza', price: 170, strikePrice: 230, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 170 }, { size: 'Full', price: 300 }], meta: '⚡ 20 mins', rating: '4.4' },
    { id: 'c4', category: 'Chicken', name: 'Chicken Handi', price: 190, strikePrice: 260, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 190 }, { size: 'Full', price: 350 }], meta: '⚡ 25 mins', rating: '4.7' },
    { id: 'c5', category: 'Chicken', name: 'Chicken Butter Masala', price: 180, strikePrice: 250, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 180 }, { size: 'Full', price: 330 }], meta: '⚡ 25 mins', rating: '4.8' },
    { id: 'c6', category: 'Chicken', name: 'Chicken Masala', price: 200, strikePrice: 280, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 200 }, { size: 'Full', price: 380 }], meta: '⚡ 30 mins', rating: '4.5' },
    { id: 'c7', category: 'Chicken', name: 'Chicken Tikka Masala', price: 190, strikePrice: 260, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 190 }, { size: 'Full', price: 350 }], meta: '⚡ 25 mins', rating: '4.7' },
    { id: 'c9', category: 'Chicken', name: 'Chicken Tikka Butter Masala', price: 200, strikePrice: 270, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 200 }, { size: 'Full', price: 370 }], meta: '⚡ 30 mins', rating: '4.8' },
    { id: 'c8', category: 'Chicken', name: 'Chicken Dehati', price: 480, strikePrice: 550, veg: false, needsSpice: true, variants: [{ size: 'Full', price: 480 }], meta: '⚡ Bestseller', rating: '4.9' },

    // ---------- KEBAB (spice selector ON) ----------
    { id: 'k1', category: 'Kebab', name: 'Chicken Tandoori', price: 180, strikePrice: 240, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 180 }, { size: 'Full', price: 350 }], meta: '⚡ Charcoal Grilled', rating: '4.8' },
    { id: 'k2', category: 'Kebab', name: 'Chicken Tikka', price: 130, strikePrice: 180, veg: false, needsSpice: true, variants: [{ size: 'Half', price: 130 }, { size: 'Full', price: 220 }], meta: '⚡ 15 mins', rating: '4.6' },
    { id: 'k3', category: 'Kebab', name: 'Chicken Leg Kebab', price: 270, strikePrice: 320, veg: false, needsSpice: true, variants: [{ size: 'Full', price: 270 }], meta: '⚡ 20 mins', rating: '4.7' },
    { id: 'k4', category: 'Kebab', name: 'Paneer Tikka', price: 120, strikePrice: 160, veg: true, needsSpice: true, img: 'images/st7.jpg', variants: [{ size: 'Half', price: 120 }, { size: 'Full', price: 200 }], meta: '⚡ Tandoor Grilled', rating: '4.8' },

    // ---------- PANEER & VEG CURRY (spice selector ON) ----------
    { id: 'v1', category: 'Veg', name: 'Mix Veg', price: 120, strikePrice: 160, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 120 }, { size: 'Full', price: 200 }], meta: '⚡ Healthy', rating: '4.2' },
    { id: 'p3', category: 'Veg', name: 'Paneer Karahi', price: 150, strikePrice: 200, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 150 }, { size: 'Full', price: 260 }], meta: '⚡ 20 mins', rating: '4.7' },
    { id: 'p6', category: 'Veg', name: 'Paneer Do Pyaza', price: 140, strikePrice: 190, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 140 }, { size: 'Full', price: 250 }], meta: '⚡ 20 mins', rating: '4.5' },
    { id: 'p4', category: 'Veg', name: 'Paneer Handi', price: 160, strikePrice: 210, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 160 }, { size: 'Full', price: 280 }], meta: '⚡ 20 mins', rating: '4.5' },
    { id: 'p7', category: 'Veg', name: 'Paneer Masala', price: 140, strikePrice: 190, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 140 }, { size: 'Full', price: 240 }], meta: '⚡ 20 mins', rating: '4.4' },
    { id: 'p1', category: 'Veg', name: 'Paneer Butter Masala', price: 160, strikePrice: 220, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 160 }, { size: 'Full', price: 280 }], meta: '⚡ Sweet & Rich', rating: '4.9' },
    { id: 'p5', category: 'Veg', name: 'Paneer Tikka Masala', price: 160, strikePrice: 220, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 160 }, { size: 'Full', price: 280 }], meta: '⚡ 25 mins', rating: '4.8' },
    { id: 'p2', category: 'Veg', name: 'Matar Paneer', price: 150, strikePrice: 200, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 150 }, { size: 'Full', price: 270 }], meta: '⚡ 20 mins', rating: '4.6' },

    // ---------- MUSHROOM CURRY (spice selector ON) ----------
    { id: 'v2', category: 'Veg Curry', name: 'Mushroom Masala', price: 160, strikePrice: 220, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 160 }, { size: 'Full', price: 280 }], meta: '⚡ 20 mins', rating: '4.5' },
    { id: 'v3', category: 'Veg Curry', name: 'Mushroom Butter Masala', price: 170, strikePrice: 230, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 170 }, { size: 'Full', price: 290 }], meta: '⚡ 20 mins', rating: '4.6' },
    { id: 'v4', category: 'Veg Curry', name: 'Mushroom Matar Masala', price: 180, strikePrice: 240, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 180 }, { size: 'Full', price: 300 }], meta: '⚡ 25 mins', rating: '4.4' },
    { id: 'v5', category: 'Veg Curry', name: 'Mushroom Karahi', price: 160, strikePrice: 220, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 160 }, { size: 'Full', price: 300 }], meta: '⚡ 20 mins', rating: '4.3' },
    { id: 'v6', category: 'Veg Curry', name: 'Mushroom Handi', price: 170, strikePrice: 230, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 170 }, { size: 'Full', price: 300 }], meta: '⚡ 25 mins', rating: '4.5' },
    { id: 'v7', category: 'Veg Curry', name: 'Mushroom Do Pyaza', price: 160, strikePrice: 220, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 160 }, { size: 'Full', price: 280 }], meta: '⚡ 25 mins', rating: '4.4' },
    { id: 'v8', category: 'Veg Curry', name: 'Mushroom Tikka Masala', price: 180, strikePrice: 240, veg: true, needsSpice: true, variants: [{ size: 'Half', price: 180 }, { size: 'Full', price: 320 }], meta: '⚡ 25 mins', rating: '4.6' },

    // ---------- RICE & ROTI (no spice selector) ----------
    { id: 'r2', category: 'RotiRice', name: 'Steam Rice', price: 60, strikePrice: 80, veg: true, needsSpice: false, variants: [{ size: 'Half', price: 60 }, { size: 'Full', price: 120 }], meta: '⚡ 10 mins', rating: '4.0' },
    { id: 'r1', category: 'RotiRice', name: 'Jeera Rice', price: 80, strikePrice: 100, veg: true, needsSpice: false, variants: [{ size: 'Half', price: 80 }, { size: 'Full', price: 130 }], meta: '⚡ 10 mins', rating: '4.4' },
    { id: 'r5', category: 'RotiRice', name: 'Matar Pulao', price: 70, strikePrice: 90, veg: true, needsSpice: false, variants: [{ size: 'Half', price: 70 }, { size: 'Full', price: 140 }], meta: '⚡ 15 mins', rating: '4.2' },
    { id: 'r4', category: 'RotiRice', name: 'Veg Pulao', price: 90, strikePrice: 120, veg: true, needsSpice: false, variants: [{ size: 'Half', price: 90 }, { size: 'Full', price: 140 }], meta: '⚡ 15 mins', rating: '4.3' },
    { id: 'r3', category: 'RotiRice', name: 'Paneer Pulao', price: 100, strikePrice: 130, veg: true, needsSpice: false, variants: [{ size: 'Half', price: 100 }, { size: 'Full', price: 160 }], meta: '⚡ 15 mins', rating: '4.6' },
    { id: 'b4', category: 'RotiRice', name: 'Lachha Paratha', price: 25, strikePrice: 35, veg: true, needsSpice: false, variants: [{ size: 'Per Piece', price: 25 }], meta: '⚡ 5-10 mins', rating: '4.7' },
    { id: 'b8', category: 'RotiRice', name: 'Tandoori Roti', price: 20, strikePrice: 30, veg: true, needsSpice: false, variants: [{ size: 'Per Piece', price: 20 }], meta: '⚡ 5 mins', rating: '4.3' },
    { id: 'b3', category: 'RotiRice', name: 'Tandoori Butter Roti', price: 25, strikePrice: 35, veg: true, needsSpice: false, variants: [{ size: 'Per Piece', price: 25 }], meta: '⚡ 5 mins', rating: '4.5' },
    { id: 'b7', category: 'RotiRice', name: 'Plain Naan', price: 30, strikePrice: 40, veg: true, needsSpice: false, variants: [{ size: 'Per Piece', price: 30 }], meta: '⚡ 5 mins', rating: '4.3' },
    { id: 'b1', category: 'RotiRice', name: 'Butter Naan', price: 35, strikePrice: 45, veg: true, needsSpice: false, variants: [{ size: 'Per Piece', price: 35 }], meta: '⚡ 5-10 mins', rating: '4.8' },
    { id: 'b2', category: 'RotiRice', name: 'Garlic Naan', price: 70, strikePrice: 90, veg: true, needsSpice: false, variants: [{ size: 'Per Piece', price: 70 }], meta: '⚡ 5-10 mins', rating: '4.9' },
    { id: 'b5', category: 'RotiRice', name: 'Paneer Kulcha', price: 80, strikePrice: 100, veg: true, needsSpice: false, variants: [{ size: 'Per Piece', price: 80 }], meta: '⚡ 10 mins', rating: '4.8' },
    { id: 'b6', category: 'RotiRice', name: 'Onion Kulcha', price: 50, strikePrice: 65, veg: true, needsSpice: false, variants: [{ size: 'Per Piece', price: 50 }], meta: '⚡ 10 mins', rating: '4.5' },
    { id: 'b9', category: 'RotiRice', name: 'Stuffed Naan', price: 60, strikePrice: 80, veg: true, needsSpice: false, variants: [{ size: 'Per Piece', price: 60 }], meta: '⚡ 10 mins', rating: '4.6' },
    { id: 'b10', category: 'RotiRice', name: 'Stuffed Paratha', price: 60, strikePrice: 80, veg: true, needsSpice: false, variants: [{ size: 'Per Piece', price: 60 }], meta: '⚡ 10 mins', rating: '4.6' }
];

// 🧮 SHARED BILLING RULES (used by the customer app AND the admin panel, so both always agree)
const KavyaRules = {
    deliveryFee(store) {
        const f = (store && typeof store.deliveryFee === 'number') ? store.deliveryFee : APP_CONFIG.delivery_fee;
        return Math.min(40, Math.max(30, f));                       // flat Rs 30 - 40
    },
    freeAbove(store) {
        const t = (store && typeof store.freeDeliveryThreshold === 'number') ? store.freeDeliveryThreshold : APP_CONFIG.free_delivery_threshold;
        return Math.max(APP_CONFIG.free_delivery_threshold, t);      // never below Rs 499
    },
    gstRate(store) {
        return (store && typeof store.gstRate === 'number') ? store.gstRate : APP_CONFIG.gst_rate;
    },
    // Coins: only on food subtotal Rs 299+, max = min(10% of subtotal, Rs 50), 1 coin = Rs 1
    coinLimit(subtotal) {
        if (subtotal < APP_CONFIG.coin_redeem_min_subtotal) return 0;
        return Math.floor(Math.min(subtotal * APP_CONFIG.coin_redeem_max_pct, APP_CONFIG.coin_redeem_max_amount));
    },
    // Coins earned after an order is Delivered (3% of the food value paid for)
    coinsEarned(foodAmount) {
        return Math.max(0, Math.floor(foodAmount * APP_CONFIG.coin_earn_rate));
    },
    // Coupons live in settings/store.coupons (managed in Admin > Settings > Coupons). If the owner never created any,
    // the built-in KAVYA15 (15% on food Rs 2000+, cap Rs 300) is used.
    // A coupon: { code, type: 'percent' | 'flat', value, minSubtotal, maxCap, active }
    defaultCoupon() {
        return { code: String(APP_CONFIG.bulk_coupon_code).toUpperCase(), type: 'percent', value: Math.round(APP_CONFIG.bulk_coupon_percent * 100), minSubtotal: APP_CONFIG.bulk_coupon_min_subtotal, maxCap: APP_CONFIG.bulk_coupon_max_discount, active: true };
    },
    couponList(store) {
        if (store && Array.isArray(store.coupons)) return store.coupons.filter(c => c && typeof c.code === 'string');
        return [this.defaultCoupon()];
    },
    couponAmount(c, subtotal) {
        const raw = c.type === 'flat' ? Number(c.value) || 0 : Math.floor(subtotal * (Number(c.value) || 0) / 100);
        return Math.max(0, Math.min(Math.floor(raw), Math.floor(Number(c.maxCap) || 0), subtotal));
    },
    // Coupon check. Works for every coupon the owner created. A coupon and coins can never be used together (see bill()).
    coupon(code, subtotal, store) {
        const c = String(code || '').trim().toUpperCase();
        if (!c) return { ok: false, discount: 0, message: '' };
        const found = this.couponList(store).find(x => String(x.code).toUpperCase() === c);
        if (!found || found.active === false) return { ok: false, discount: 0, message: 'Invalid coupon code' };
        const min = Number(found.minSubtotal) || 0;
        if (subtotal < min) return { ok: false, discount: 0, message: `Coupon works on food orders of ₹${min}+` };
        const d = this.couponAmount(found, subtotal);
        if (d <= 0) return { ok: false, discount: 0, message: 'Coupon is not valid for this order' };
        return { ok: true, discount: d, code: c, message: `Coupon applied: -₹${d}` };
    },
    // Short human text for banners, e.g. "15% OFF ON ₹2000+ • CODE KAVYA15" (first active coupon, or '' when there is none)
    couponBanner(store) {
        const c = this.couponList(store).find(x => x.active !== false);
        if (!c) return '';
        const what = c.type === 'flat' ? `₹${Number(c.value)} OFF` : `${Number(c.value)}% OFF`;
        return `${what} ON ₹${Number(c.minSubtotal) || 0}+ • CODE ${String(c.code).toUpperCase()}`;
    },
    // Indian mobile: 10 digits, starts with 6-9, and not an obvious dummy number
    validPhone(p) {
        const v = String(p || '').trim();
        if (!/^[6-9]\d{9}$/.test(v)) return false;
        if (/^(\d)\1{9}$/.test(v)) return false;                        // 9999999999
        if (['1234567890', '9876543210', '0123456789', '6789012345', '7890123456', '8901234567', '9012345678'].indexOf(v) > -1) return false;
        return true;
    },
    // Shop hours + manual master switch.
    //   store.isOpen === false            -> closed by the owner (the OPEN / CLOSED button)
    //   store.autoClose === true          -> also closed outside 11:00 - 23:00, unless the owner pressed OPEN
    //                                        (that sets store.forceOpenUntil, a time in ms)
    // returns { open, reason: '' | 'manual' | 'hours', message }
    shopState(store, now) {
        const d = now || new Date();
        const s = store || {};
        if (s.isOpen === false) return { open: false, reason: 'manual', message: (typeof s.closedMessage === 'string' && s.closedMessage) || 'We are closed right now. You can browse the menu, but ordering is paused.' };
        if (s.autoClose === true) {
            const h = d.getHours() + d.getMinutes() / 60;
            const inside = h >= APP_CONFIG.shop_open_hour && h < APP_CONFIG.shop_close_hour;
            const forced = Number(s.forceOpenUntil) > d.getTime();
            if (!inside && !forced) return { open: false, reason: 'hours', message: `Kitchen opens at ${APP_CONFIG.shop_open_hour > 12 ? APP_CONFIG.shop_open_hour - 12 : APP_CONFIG.shop_open_hour}:00 ${APP_CONFIG.shop_open_hour >= 12 ? 'PM' : 'AM'}. You can still browse the menu and book a table.` };
        }
        return { open: true, reason: '', message: '' };
    },
    // mode: 'delivery' | 'pickup' | 'dine'.  A coupon and coins can NEVER be used together (coupon wins).
    bill(o) {
        const subtotal = Math.max(0, Number(o.subtotal) || 0);
        const mode = o.mode || 'delivery';
        const gst = Math.floor(subtotal * this.gstRate(o.store));
        const deliveryBlocked = mode === 'delivery' && subtotal < APP_CONFIG.min_delivery_order;
        const delivery = mode === 'delivery' ? (subtotal >= this.freeAbove(o.store) ? 0 : this.deliveryFee(o.store)) : 0;
        const cp = this.coupon(o.couponCode, subtotal, o.store);
        let couponDiscount = cp.ok ? cp.discount : 0;
        let coinDiscount = 0;
        if (!cp.ok && o.useCoins) coinDiscount = Math.min(Math.max(0, Math.floor(Number(o.coinBalance) || 0)), this.coinLimit(subtotal));
        const total = Math.max(0, subtotal + gst + delivery - couponDiscount - coinDiscount);
        return { subtotal, gst, delivery, deliveryBlocked, couponDiscount, couponCode: cp.ok ? cp.code : '', couponMessage: cp.message, coinDiscount, total };
    }
};
