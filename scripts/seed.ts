/**
 * Demo data seeder.   npm run seed          -> add demo data (idempotent: replaces previous demo data)
 *                     npm run seed:reset    -> remove ONLY demo data (real business data is never touched)
 *
 * Every record created here has isDemo=true. The site shows demo records only while
 * Settings → "Demo mode" is ON, and excludes them everywhere when it is OFF.
 * Food/gallery photos are intentionally left blank/placeholder: upload your own from /admin.
 */
import "./load-env";

import mongoose from "mongoose";
import crypto from "crypto";
import { connectDB } from "../src/lib/db";
import { hashPassword } from "../src/lib/auth";
import { slugify } from "../src/lib/utils";
import {
  Admin, AnalyticsEvent, Coupon, Customer, FoodAddon, MediaLibrary, MenuCategory, MenuItem, Notification, Order, OrderItem, Payment,
  RestaurantSettings, Reservation, Review, Table, VisitorSession, ContactMessage, PixelSettings,
} from "../src/models";

const RESET = process.argv.includes("--reset");
const rnd = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (a: any[]): any => a[rnd(0, a.length - 1)];
const r2 = (n: number) => Math.round(n * 100) / 100;
const daysAgo = (d: number, h = rnd(10, 22), m = rnd(0, 59)) => { const x = new Date(); x.setDate(x.getDate() - d); x.setHours(h, m, rnd(0, 59), 0); return x; };

// Unsplash stock photos (free to use, hot-linked). Replace with your own photos from Admin before launch.
const IMG = (id: string, w = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`;
const POOLS: string[][] = [
  ["photo-1555939594-58d7cb561ad1", "photo-1540189549336-e6e99c3679fe", "photo-1512621776951-a57141f2eefd"],
  ["photo-1585937421612-70a008356fbe", "photo-1631452180519-c014fe946bc7", "photo-1565557623262-b51c2513a641", "photo-1601050690597-df0568f70950"],
  ["photo-1563379091339-03b21ab4a4f8", "photo-1589302168068-964664d93dc0", "photo-1596797038530-2c107229654b"],
  ["photo-1606491956689-2ea866880c84", "photo-1596797038530-2c107229654b"],
  ["photo-1551024601-bec78aea704b", "photo-1578985545062-69928b1d9587", "photo-1567620905732-2d1ec7ab7445"],
  ["photo-1495474472287-4d71bcdd2085", "photo-1544145945-f90425340c7e", "photo-1556679343-c7306c1976bc"],
];
const HERO_IMG = IMG("photo-1517248135467-4c7edcad34c4", 1920);
const STORY_IMG = IMG("photo-1414235077428-338989a2e8c0", 1200);

const CATEGORIES = [
  ["Starters", "Small plates to begin with"], ["Main Course", "Hearty curries and grills"], ["Biryani & Rice", "Slow-cooked and fragrant"],
  ["Breads", "Fresh from the tandoor"], ["Desserts", "Sweet endings"], ["Beverages", "Fresh juices, shakes and chai"],
];

// [name, category index, veg, price, description, tags, flags, portions]
type D = [string, number, boolean, number, string, string[], string, [string, number][]?];
const DISHES: D[] = [
  ["Paneer Tikka", 0, true, 260, "Char-grilled cottage cheese marinated in spiced yoghurt.", ["paneer", "tandoor"], "fp", [["Half", 260], ["Full", 440]]],
  ["Hara Bhara Kebab", 0, true, 220, "Spinach and green pea patties, pan seared.", ["kebab"], ""],
  ["Crispy Corn", 0, true, 190, "Golden fried sweet corn tossed with pepper and lime.", ["corn", "snack"], "n"],
  ["Veg Spring Rolls", 0, true, 210, "Crunchy rolls with sweet chilli dip.", ["rolls"], ""],
  ["Chicken Tikka", 0, false, 320, "Juicy chicken pieces marinated overnight and tandoor roasted.", ["chicken", "tandoor"], "fp", [["Half", 320], ["Full", 560]]],
  ["Afghani Chicken", 0, false, 340, "Creamy, mildly spiced chicken malai skewers.", ["chicken", "creamy"], ""],
  ["Fish Amritsari", 0, false, 360, "Gram-flour battered fish with ajwain.", ["fish"], "n"],
  ["Mutton Seekh Kebab", 0, false, 380, "Hand-minced mutton skewers with fresh herbs.", ["mutton", "kebab"], ""],
  ["Paneer Butter Masala", 1, true, 290, "Soft paneer in a rich tomato-butter gravy.", ["paneer", "curry"], "fp", [["Regular", 290], ["Large", 460]]],
  ["Dal Makhani", 1, true, 250, "Black lentils simmered overnight with cream and butter.", ["dal"], "fp"],
  ["Kadai Vegetable", 1, true, 240, "Seasonal vegetables in a spicy kadai masala.", ["curry"], ""],
  ["Palak Paneer", 1, true, 270, "Paneer cubes folded into silky spinach.", ["paneer", "spinach"], ""],
  ["Malai Kofta", 1, true, 280, "Fried paneer-potato dumplings in cashew gravy.", ["kofta"], "n"],
  ["Butter Chicken", 1, false, 340, "The classic – tandoori chicken in tomato-cream sauce.", ["chicken", "curry"], "fp", [["Regular", 340], ["Large", 540]]],
  ["Chicken Chettinad", 1, false, 330, "Fiery South Indian pepper chicken curry.", ["chicken", "spicy"], ""],
  ["Mutton Rogan Josh", 1, false, 420, "Kashmiri-style slow cooked mutton.", ["mutton"], "p"],
  ["Fish Curry", 1, false, 380, "Coastal curry with coconut and kokum.", ["fish"], ""],
  ["Veg Dum Biryani", 2, true, 260, "Basmati layered with vegetables and saffron, sealed and slow cooked.", ["biryani"], "p", [["Regular", 260], ["Family", 620]]],
  ["Hyderabadi Chicken Biryani", 2, false, 320, "Dum-cooked, fragrant and unapologetically spicy.", ["biryani", "chicken"], "fp", [["Regular", 320], ["Family", 760]]],
  ["Mutton Biryani", 2, false, 420, "Tender mutton on long grain rice with fried onions.", ["biryani", "mutton"], ""],
  ["Jeera Rice", 2, true, 140, "Basmati tempered with cumin and ghee.", ["rice"], ""],
  ["Butter Naan", 3, true, 55, "Soft leavened bread brushed with butter.", ["naan"], "p"],
  ["Garlic Naan", 3, true, 65, "Naan topped with roasted garlic and coriander.", ["naan"], ""],
  ["Tandoori Roti", 3, true, 35, "Whole wheat bread from the tandoor.", ["roti"], ""],
  ["Laccha Paratha", 3, true, 60, "Flaky layered whole wheat paratha.", ["paratha"], "n"],
  ["Gulab Jamun", 4, true, 120, "Warm milk dumplings in cardamom syrup (2 pcs).", ["sweet"], "p"],
  ["Rasmalai", 4, true, 150, "Soft cheese discs in saffron milk (2 pcs).", ["sweet"], ""],
  ["Chocolate Brownie", 4, true, 180, "Warm brownie with vanilla ice cream.", ["chocolate"], "n"],
  ["Sweet Lassi", 5, true, 110, "Thick, chilled and topped with malai.", ["lassi"], "p", [["Glass", 110], ["Large", 160]]],
  ["Masala Chai", 5, true, 60, "Ginger-cardamom tea brewed with milk.", ["tea"], ""],
  ["Fresh Lime Soda", 5, true, 90, "Sweet, salted or mixed.", ["soda"], ""],
  ["Cold Coffee", 5, true, 150, "Blended with ice cream.", ["coffee"], "n"],
];

const ADDONS: [string, number, boolean][] = [["Extra Cheese", 40, true], ["Extra Gravy", 30, true], ["Raita", 40, true], ["Papad", 20, true], ["Extra Butter", 20, true], ["Boiled Egg", 25, false], ["Ice Cream Scoop", 50, true]];
const REVIEWS: [string, number, string][] = [
  ["Aarav S.", 5, "The butter chicken is the best I've had in the city. Delivery was quick and everything arrived hot."],
  ["Meera K.", 5, "Lovely ambience and warm staff. The dal makhani and garlic naan are a must."],
  ["Rohan P.", 4, "Great biryani, generous portions. Would love a few more dessert options."],
  ["Sneha D.", 5, "Booked a table for my parents' anniversary – they arranged everything perfectly."],
  ["Imran Q.", 4, "Kebabs were superb. Service was slightly slow on a busy Saturday but worth the wait."],
  ["Priya N.", 5, "Ordered online for a family lunch. Packaging was neat and food tasted fresh."],
];

async function wipeDemo() {
  const f = { isDemo: true };
  await Promise.all([
    Order.deleteMany(f), OrderItem.deleteMany(f), Payment.deleteMany(f), Customer.deleteMany(f), Reservation.deleteMany(f), Review.deleteMany(f),
    ContactMessage.deleteMany(f), Coupon.deleteMany(f), Table.deleteMany(f), MenuItem.deleteMany(f), MenuCategory.deleteMany(f), FoodAddon.deleteMany(f),
    AnalyticsEvent.deleteMany(f), VisitorSession.deleteMany(f), Notification.deleteMany(f), MediaLibrary.deleteMany({ publicId: /^demo\// }),
  ]);
}

async function main() {
  await connectDB();
  await wipeDemo();
  if (RESET) {
    await RestaurantSettings.updateOne({ key: "main" }, { $set: { demoMode: false } });
    console.log("✓ Demo data removed. Demo mode switched off. Real data untouched.");
    return process.exit(0);
  }
  const D = { isDemo: true };

  /* Settings (does not overwrite an existing real configuration except demoMode) */
  const existing = await RestaurantSettings.findOne({ key: "main" });
  const branding = {
    name: "Saffron & Spice", tagline: "Where every plate tells a story", heroTitle: "Taste the Tradition",
    heroSubtitle: "Slow-cooked curries, tandoor-fresh breads and biryani that keeps people coming back.", welcomeMessage: "Welcome to Saffron & Spice", heroImageUrl: HERO_IMG, storyImageUrl: STORY_IMG,
    story: "Saffron & Spice began as a family kitchen with one rule: never rush the masala. Today we still grind our spices in-house, marinate overnight and cook every dish to order.\n\n(Demo text – replace from Admin → Website CMS.)",
    history: "Opened in 2012 as a 20-seater café, we grew one loyal table at a time into the neighbourhood's favourite for family dinners and celebrations.",
    mission: "Serve honest, freshly prepared food that makes every guest feel at home.", vision: "To be the most loved neighbourhood restaurant – known for flavour, warmth and consistency.",
    qualityInfo: "Fresh produce delivered daily. No artificial colours. Cooked in small batches. Hygiene audited quarterly.",
    address: "12, Market Road, Demo City – 400001", phone: "+91 98765 43210", whatsapp: "919876543210", email: "hello@saffronspice.example",
    openingHours: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => ({ day, open: "11:00", close: day === "Friday" || day === "Saturday" ? "23:30" : "23:00", closed: false })),
    chefs: [{ name: "Chef Arjun Mehta", role: "Executive Chef", photoUrl: IMG("photo-1577219491135-ce391730fb2c", 700), bio: "20 years across Delhi, Lucknow and Dubai kitchens." }, { name: "Chef Fatima Khan", role: "Head of Tandoor & Biryani", photoUrl: IMG("photo-1583394293214-28ded15ee548", 700), bio: "Keeper of the family dum recipes." }],
    social: { instagram: "https://instagram.com/", facebook: "https://facebook.com/" },
  };
  if (!existing) await RestaurantSettings.create({ key: "main", ...branding, demoMode: true });
  else await RestaurantSettings.updateOne({ key: "main" }, { $set: { demoMode: true, ...(existing.story ? {} : branding) } });
  if (existing) {
    const fill: any = {};
    if (!existing.heroImageUrl) fill.heroImageUrl = HERO_IMG;
    if (!existing.storyImageUrl) fill.storyImageUrl = STORY_IMG;
    if (Object.keys(fill).length) await RestaurantSettings.updateOne({ key: "main" }, { $set: fill });
  }
  await PixelSettings.updateOne({ key: "main" }, { $setOnInsert: { key: "main" } }, { upsert: true });

  /* Admin */
  const email = (process.env.ADMIN_EMAIL || "owner@example.com").toLowerCase();
  if (!(await Admin.findOne({ email }))) {
    await Admin.create({ name: process.env.ADMIN_NAME || "Restaurant Owner", email, passwordHash: await hashPassword(process.env.ADMIN_PASSWORD || "ChangeThisPassword#123"), role: "owner" });
    console.log(`✓ Admin created: ${email}`);
  }

  /* Menu */
  const cats: any[] = await MenuCategory.insertMany(CATEGORIES.map(([name, description], i) => ({ name, slug: `${slugify(name)}-demo`, description, sortOrder: i, active: true, imageUrl: IMG(POOLS[i % POOLS.length][0], 500), ...D })));
  const addons: any[] = await FoodAddon.insertMany(ADDONS.map(([name, price, isVeg]) => ({ name, price, isVeg, available: true, ...D })));
  const addonFor = (veg: boolean, cat: number) => addons.filter((a) => (veg ? a.isVeg : true) && (cat === 1 || cat === 2 ? ["Extra Gravy", "Raita", "Papad", "Extra Butter", "Boiled Egg"].includes(a.name) : cat === 3 ? ["Extra Butter", "Extra Cheese"].includes(a.name) : cat === 4 ? ["Ice Cream Scoop"] .includes(a.name) : []));
  const items: any[] = await MenuItem.insertMany(DISHES.map(([name, c, veg, price, description, tags, flags, portions], idx) => ({
    imageUrl: IMG(POOLS[c % POOLS.length][idx % POOLS[c % POOLS.length].length]),
    name, slug: `${slugify(name)}-demo`, description, category: cats[c]._id, isVeg: veg, basePrice: price, portions: (portions ?? []).map(([n, p]) => ({ name: n, price: p })),
    addons: addonFor(veg, c).map((a) => a._id), customizations: c <= 2 ? [{ name: "Spice level", options: ["Mild", "Medium", "Hot"] }] : [],
    featured: flags.includes("f"), popular: flags.includes("p"), isNewArrival: flags.includes("n"), available: name !== "Fish Amritsari", spiceLevel: c <= 2 ? rnd(1, 3) : 0, tags, views: rnd(40, 900), ...D,
  })));

  /* Coupons */
  const soon = new Date(); soon.setMonth(soon.getMonth() + 3);
  await Coupon.insertMany([
    { code: "WELCOME10", description: "10% off your first order", type: "percent", value: 10, maxDiscount: 100, minOrder: 300, expiresAt: soon, usageLimit: 500, perCustomerLimit: 1, ...D },
    { code: "FLAT100", description: "₹100 off on orders above ₹800", type: "fixed", value: 100, minOrder: 800, expiresAt: soon, ...D },
    { code: "FEAST20", description: "20% off – up to ₹250 on family feasts", type: "percent", value: 20, maxDiscount: 250, minOrder: 1200, expiresAt: soon, ...D },
    { code: "OLDDEAL", description: "Expired sample coupon", type: "percent", value: 15, expiresAt: daysAgo(10), active: true, showOnSite: false, ...D },
  ]);

  /* Tables */
  const tables: any[] = await Table.insertMany([["T1", 2], ["T2", 2], ["T3", 4], ["T4", 4], ["T5", 4], ["T6", 6], ["T7", 8], ["T8", 10]].map(([name, capacity]) => ({ name, capacity, active: true, ...D })));

  /* Customers */
  const names = ["Aarav Sharma", "Meera Kapoor", "Rohan Patel", "Sneha Desai", "Imran Qureshi", "Priya Nair", "Karan Malhotra", "Ananya Iyer", "Vikram Singh", "Divya Reddy", "Farhan Ali", "Neha Joshi"];
  const customers: any[] = await Customer.insertMany(names.map((name, i) => ({ name, email: `demo.customer${i + 1}@example.com`, phone: `98${rnd(10000000, 99999999)}`, registered: i % 3 !== 0, createdAt: daysAgo(rnd(1, 80)), ...D })));

  /* Orders (last 75 days, ~3 per day, increasing trend) */
  const sampleOrders: any[] = [], sampleItems: any[] = [], samplePayments: any[] = [];
  let seq = 1;
  for (let day = 75; day >= 0; day--) {
    const n = rnd(1, 3) + (day < 30 ? 1 : 0) + (day % 7 === 5 || day % 7 === 6 ? 2 : 0);
    for (let k = 0; k < n; k++) {
      const cust = pick(customers), type = Math.random() < 0.7 ? "delivery" : "takeaway";
      const lines = Array.from({ length: rnd(1, 4) }, () => { const it = pick(items); const q = rnd(1, 3); const portion = it.portions?.length ? pick(it.portions) : undefined; const unit = portion?.price ?? it.basePrice; return { menuItem: it._id, category: it.category, name: it.name, portion: portion?.name, addons: [], customizations: [], unitPrice: unit, quantity: q, lineTotal: r2(unit * q) }; });
      const subtotal = r2(lines.reduce((a, l) => a + l.lineTotal, 0));
      const code = subtotal >= 800 && Math.random() < 0.3 ? "FLAT100" : undefined;
      const discount = code ? 100 : 0;
      const tax = r2((subtotal - discount) * 0.05), delivery = type === "delivery" && subtotal - discount < 500 ? 40 : 0;
      const total = r2(subtotal - discount + tax + delivery);
      const method = type === "delivery" ? (Math.random() < 0.55 ? "cod" : "razorpay") : (Math.random() < 0.6 ? "pay_at_restaurant" : "razorpay");
      const old = day > 1;
      const status = old ? (Math.random() < 0.06 ? "cancelled" : "delivered") : pick(["pending", "confirmed", "preparing", "ready", "delivered"]);
      const at = daysAgo(day);
      const paid = method === "razorpay" ? status !== "cancelled" : status === "delivered";
      const id = new mongoose.Types.ObjectId();
      sampleOrders.push({ _id: id, orderNumber: `DEMO-${String(seq++).padStart(5, "0")}`, trackingToken: crypto.randomBytes(8).toString("hex"), customer: cust._id, customerSnapshot: { name: cust.name, phone: cust.phone, email: cust.email }, type, address: type === "delivery" ? { line1: `${rnd(1, 99)}, Demo Street`, city: "Demo City", pincode: "400001" } : undefined, status, statusHistory: [{ status: "pending", at, by: "customer" }], paymentMethod: method, paymentStatus: method === "razorpay" ? (status === "cancelled" ? "failed" : "paid") : paid ? "paid" : "unpaid", subtotal, discount, couponCode: code, taxAmount: tax, deliveryCharge: delivery, total, refundedAmount: 0, createdAt: at, updatedAt: at, purchaseEventSent: true, ...D });
      lines.forEach((l) => sampleItems.push({ ...l, order: id, isDemo: true, createdAt: at, updatedAt: at }));
      samplePayments.push({ order: id, provider: method, amount: total, currency: "INR", status: paid ? "paid" : "created", signatureVerified: method === "razorpay" && paid, isDemo: true, createdAt: at, updatedAt: at });
    }
  }
  await Order.collection.insertMany(sampleOrders);
  await OrderItem.collection.insertMany(sampleItems);
  await Payment.collection.insertMany(samplePayments);

  /* Reservations */
  const rs: any[] = [];
  for (let i = 0; i < 14; i++) {
    const off = rnd(-10, 10), d = new Date(); d.setDate(d.getDate() + off);
    const h = rnd(12, 20), m = pick([0, 30]), guests = rnd(2, 8), table = tables.find((t) => t.capacity >= guests)!;
    rs.push({ name: pick(names), phone: `98${rnd(10000000, 99999999)}`, date: d.toISOString().slice(0, 10), time: `${String(h).padStart(2, "0")}:${m ? "30" : "00"}`, startMinutes: h * 60 + m, endMinutes: h * 60 + m + 90, guests, table: table._id, status: off < 0 ? pick(["completed", "completed", "no_show", "rejected"]) : pick(["pending", "approved", "approved"]), ...D });
  }
  // avoid demo overlaps on the same table/date
  const seen = new Set<string>(); const safe = rs.filter((r) => { const k = `${r.table}-${r.date}-${r.time}`; if (seen.has(k)) return false; seen.add(k); return true; });
  await Reservation.insertMany(safe);

  /* Reviews / messages */
  await Review.insertMany(REVIEWS.map(([name, rating, comment]) => ({ name, rating, comment, approved: true, ...D })));
  await Review.create({ name: "Pending Guest", rating: 4, comment: "Sample review waiting for your approval.", approved: false, ...D });
  await ContactMessage.insertMany([{ name: "Kabir Anand", email: "kabir@example.com", subject: "Birthday party for 25", message: "Do you take group bookings for a birthday on the 20th?", ...D }, { name: "Isha Rao", phone: "9876500000", subject: "Catering", message: "Do you cater for office lunches?", ...D }]);

  /* Gallery (clearly marked placeholders) */
  const gal: [string, string, string][] = [
    ["food", "Signature Platter", "photo-1555939594-58d7cb561ad1"], ["food", "Biryani", "photo-1563379091339-03b21ab4a4f8"], ["food", "Tandoor Special", "photo-1601050690597-df0568f70950"],
    ["food", "Butter Chicken", "photo-1585937421612-70a008356fbe"], ["food", "Sweet Endings", "photo-1551024601-bec78aea704b"],
    ["interior", "Dining Hall", "photo-1555396273-367ea4eb4db5"], ["interior", "Private Booth", "photo-1559339352-11d035aa65de"],
    ["exterior", "Entrance", "photo-1552566626-52f8b828add9"], ["events", "Live Music Night", "photo-1466978913421-dad2ebd01d17"], ["special", "Anniversary Dinner", "photo-1600891964092-4316c288032e"],
  ];
  await MediaLibrary.insertMany(gal.map(([tag, , id], i) => ({ publicId: `demo/gallery-${i}`, url: IMG(id, 1000), resourceType: "image", format: "jpg", bytes: 120000, folder: "demo", tag: `gallery:${tag}`, uploadedBy: "seed" })));

  /* Analytics (sessions + events over 75 days, correlated with orders) */
  const sessions: any[] = [], events: any[] = [];
  const sources = ["direct", "google", "instagram", "facebook", "whatsapp", "zomato.com"];
  for (let day = 75; day >= 0; day--) {
    const vis = rnd(25, 60) + (day < 30 ? 25 : 0);
    for (let v = 0; v < vis; v++) {
      const vid = crypto.randomBytes(8).toString("hex"), sid = crypto.randomBytes(8).toString("hex"), at = daysAgo(day);
      const device = Math.random() < 0.72 ? "mobile" : Math.random() < 0.9 ? "desktop" : "tablet";
      const pv = rnd(1, 6);
      sessions.push({ visitorId: vid, sessionId: sid, device, browser: pick(["Chrome", "Safari", "Edge"]), source: pick(sources), landingPath: "/", pageViews: pv, firstSeenAt: at, lastSeenAt: at, isDemo: true, createdAt: at, updatedAt: at });
      for (let p = 0; p < pv; p++) events.push({ type: "page_view", visitorId: vid, sessionId: sid, path: pick(["/", "/menu", "/about", "/offers"]), at, isDemo: true });
      if (Math.random() < 0.45) events.push({ type: "menu_view", visitorId: vid, sessionId: sid, path: "/menu", at, isDemo: true });
      if (Math.random() < 0.22) { events.push({ type: "add_to_cart", visitorId: vid, sessionId: sid, value: rnd(150, 600), at, isDemo: true }); if (Math.random() < 0.55) events.push({ type: "checkout_start", visitorId: vid, sessionId: sid, at, isDemo: true }); }
      if (Math.random() < 0.04) events.push({ type: "whatsapp_click", visitorId: vid, sessionId: sid, at, isDemo: true });
    }
  }
  await VisitorSession.collection.insertMany(sessions);
  await AnalyticsEvent.collection.insertMany(events);

  console.log(`✓ Demo data created: ${items.length} dishes, ${customers.length} customers, ${sampleOrders.length} orders, ${safe.length} reservations, ${sessions.length} visitor sessions.`);
  console.log("  Demo mode is ON. Admin → Settings → turn it OFF before going live, or run: npm run seed:reset");
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
