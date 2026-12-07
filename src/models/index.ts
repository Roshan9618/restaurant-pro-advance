import mongoose, { Schema, Model, InferSchemaType } from "mongoose";

const opts = { timestamps: true } as const;
const oid = Schema.Types.ObjectId;

// Loosely typed on purpose: keeps strict builds from failing on Mongoose generic inference.
// Returns `any` so query results (.lean(), .find(), .aggregate()) never fail strict type-checking in `next build`.
function model(name: string, schema: any): any {
  return mongoose.models[name] || mongoose.model(name, schema);
}

/* ---------------- Admins ---------------- */
const AdminSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["owner", "manager", "staff"], default: "staff" },
    active: { type: Boolean, default: true },
    lastLoginAt: Date,
  },
  opts
);
export const Admin = model("Admin", AdminSchema);

/* ---------------- RestaurantSettings (singleton) ---------------- */
const SettingsSchema = new Schema(
  {
    key: { type: String, default: "main", unique: true },
    demoMode: { type: Boolean, default: false },
    name: { type: String, default: "Saffron & Spice" },
    tagline: { type: String, default: "Fine dining, made with love" },
    logoUrl: String,
    faviconUrl: String,
    heroImageUrl: String,
    storyImageUrl: String,
    heroTitle: { type: String, default: "Taste the Tradition" },
    heroSubtitle: { type: String, default: "Fresh ingredients. Authentic recipes. Unforgettable evenings." },
    welcomeMessage: { type: String, default: "Welcome to our table." },
    story: String,
    history: String,
    mission: String,
    vision: String,
    qualityInfo: String,
    address: String,
    mapEmbedUrl: String,
    phone: String,
    whatsapp: String,
    email: String,
    openingHours: [{ day: String, open: String, close: String, closed: { type: Boolean, default: false } }],
    delivery: {
      enabled: { type: Boolean, default: true },
      takeawayEnabled: { type: Boolean, default: true },
      charge: { type: Number, default: 40 },
      freeAbove: { type: Number, default: 500 },
      minOrder: { type: Number, default: 150 },
      radiusKm: { type: Number, default: 8 },
    },
    tax: { percent: { type: Number, default: 5 }, label: { type: String, default: "GST" }, inclusive: { type: Boolean, default: false } },
    currency: { type: String, default: "INR" },
    currencySymbol: { type: String, default: "₹" },
    theme: {
      primary: { type: String, default: "#c2410c" },
      fontDisplay: { type: String, default: "Playfair Display" },
      fontSans: { type: String, default: "Inter" },
    },
    homepageSections: { type: [String], default: ["hero", "categories", "featured", "offers", "popular", "story", "reviews", "hours"] },
    seo: { title: String, description: String, keywords: String, ogImage: String },
    social: { instagram: String, facebook: String, youtube: String, x: String },
    footerText: String,
    navigation: [{ label: String, href: String }],
    chefs: [{ name: String, role: String, bio: String, photoUrl: String }],
    reservation: {
      slotMinutes: { type: Number, default: 90 },
      openTime: { type: String, default: "12:00" },
      closeTime: { type: String, default: "22:30" },
      slotStepMinutes: { type: Number, default: 30 },
      maxAdvanceDays: { type: Number, default: 30 },
      autoApprove: { type: Boolean, default: false },
    },
    payments: {
      codEnabled: { type: Boolean, default: true },
      payAtRestaurantEnabled: { type: Boolean, default: true },
      razorpayEnabled: { type: Boolean, default: false },
      purchaseEventRule: { type: String, enum: ["verified_payment_or_confirmed", "order_placed"], default: "verified_payment_or_confirmed" },
    },
  },
  opts
);
export const RestaurantSettings = model("RestaurantSettings", SettingsSchema);

/* ---------------- Menu ---------------- */
const demoFlag = { isDemo: { type: Boolean, default: false, index: true } };

const MenuCategorySchema = new Schema(
  { name: { type: String, required: true }, slug: { type: String, required: true, unique: true }, description: String, imageUrl: String, sortOrder: { type: Number, default: 0 }, active: { type: Boolean, default: true }, ...demoFlag },
  opts
);
export const MenuCategory = model("MenuCategory", MenuCategorySchema);

const MenuItemSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: "" },
    category: { type: oid, ref: "MenuCategory", required: true, index: true },
    imageUrl: String,
    imagePublicId: String,
    isVeg: { type: Boolean, default: true, index: true },
    basePrice: { type: Number, required: true, min: 0 },
    portions: [{ name: String, price: Number }], // price variations / portion sizes (absolute price)
    addons: [{ type: oid, ref: "FoodAddon" }],
    customizations: [{ name: String, options: [String] }],
    available: { type: Boolean, default: true, index: true },
    featured: { type: Boolean, default: false, index: true },
    popular: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false },
    spiceLevel: { type: Number, min: 0, max: 3, default: 0 },
    tags: [String],
    views: { type: Number, default: 0 },
    ...demoFlag,
  },
  opts
);
MenuItemSchema.index({ name: "text", description: "text", tags: "text" });
export const MenuItem = model("MenuItem", MenuItemSchema);

const FoodAddonSchema = new Schema(
  { name: { type: String, required: true }, price: { type: Number, required: true, min: 0 }, isVeg: { type: Boolean, default: true }, available: { type: Boolean, default: true }, ...demoFlag },
  opts
);
export const FoodAddon = model("FoodAddon", FoodAddonSchema);

/* ---------------- Customers / Addresses ---------------- */
const CustomerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, unique: true, sparse: true },
    phone: { type: String, index: true },
    passwordHash: { type: String, select: false },
    registered: { type: Boolean, default: false }, // false = guest checkout record
    totalOrders: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    lastOrderAt: Date,
    blocked: { type: Boolean, default: false },
    ...demoFlag,
  },
  opts
);
export const Customer = model("Customer", CustomerSchema);

const AddressSchema = new Schema(
  { customer: { type: oid, ref: "Customer", required: true, index: true }, label: { type: String, default: "Home" }, line1: { type: String, required: true }, line2: String, city: String, state: String, pincode: String, landmark: String, isDefault: { type: Boolean, default: false } },
  opts
);
export const Address = model("Address", AddressSchema);

/* ---------------- Coupons ---------------- */
const CouponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: String,
    type: { type: String, enum: ["percent", "fixed"], required: true },
    value: { type: Number, required: true, min: 0 },
    maxDiscount: Number,
    minOrder: { type: Number, default: 0 },
    startsAt: Date,
    expiresAt: Date,
    usageLimit: { type: Number, default: 0 }, // 0 = unlimited
    perCustomerLimit: { type: Number, default: 0 },
    usedCount: { type: Number, default: 0 },
    showOnSite: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
    ...demoFlag,
  },
  opts
);
export const Coupon = model("Coupon", CouponSchema);

/* ---------------- Orders ---------------- */
export const ORDER_STATUSES = ["pending", "confirmed", "preparing", "ready", "out_for_delivery", "delivered", "cancelled"] as const;

const OrderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    trackingToken: { type: String, required: true, index: true },
    customer: { type: oid, ref: "Customer", index: true },
    customerSnapshot: { name: String, phone: String, email: String },
    type: { type: String, enum: ["delivery", "takeaway"], required: true },
    address: { line1: String, line2: String, city: String, pincode: String, landmark: String },
    status: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    statusHistory: [{ status: String, at: { type: Date, default: Date.now }, by: String }],
    paymentMethod: { type: String, enum: ["cod", "pay_at_restaurant", "razorpay"], required: true, index: true },
    paymentStatus: { type: String, enum: ["unpaid", "pending", "paid", "failed", "refunded", "partially_refunded"], default: "unpaid", index: true },
    subtotal: { type: Number, required: true }, // gross sales (before discount)
    discount: { type: Number, default: 0 },
    couponCode: String,
    taxAmount: { type: Number, default: 0 },
    deliveryCharge: { type: Number, default: 0 },
    total: { type: Number, required: true },
    refundedAmount: { type: Number, default: 0 },
    instructions: String,
    cancelReason: String,
    source: String,
    purchaseEventSent: { type: Boolean, default: false },
    ...demoFlag,
  },
  opts
);
OrderSchema.index({ createdAt: -1 });
export const Order = model("Order", OrderSchema);

const OrderItemSchema = new Schema(
  {
    order: { type: oid, ref: "Order", required: true, index: true },
    menuItem: { type: oid, ref: "MenuItem", index: true },
    category: { type: oid, ref: "MenuCategory", index: true },
    name: { type: String, required: true },
    portion: String,
    addons: [{ name: String, price: Number }],
    customizations: [{ name: String, choice: String }],
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
    isDemo: { type: Boolean, default: false, index: true },
  },
  opts
);
export const OrderItem = model("OrderItem", OrderItemSchema);

/* ---------------- Payments ---------------- */
const PaymentSchema = new Schema(
  {
    order: { type: oid, ref: "Order", required: true, index: true },
    provider: { type: String, enum: ["razorpay", "cod", "pay_at_restaurant"], required: true },
    providerOrderId: { type: String, index: true },
    providerPaymentId: { type: String, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    status: { type: String, enum: ["created", "paid", "failed", "refunded"], default: "created" },
    signatureVerified: { type: Boolean, default: false },
    method: String, // upi / card / netbanking – never card numbers
    failureReason: String,
    isDemo: { type: Boolean, default: false, index: true },
  },
  opts
);
export const Payment = model("Payment", PaymentSchema);

/* ---------------- Tables / Reservations ---------------- */
const TableSchema = new Schema(
  { name: { type: String, required: true }, capacity: { type: Number, required: true, min: 1 }, active: { type: Boolean, default: true }, ...demoFlag },
  opts
);
export const Table = model("Table", TableSchema);

const ReservationSchema = new Schema(
  {
    customer: { type: oid, ref: "Customer", index: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: String,
    date: { type: String, required: true, index: true }, // YYYY-MM-DD (restaurant local date)
    time: { type: String, required: true }, // HH:mm
    startMinutes: { type: Number, required: true },
    endMinutes: { type: Number, required: true },
    guests: { type: Number, required: true, min: 1 },
    table: { type: oid, ref: "Table" },
    status: { type: String, enum: ["pending", "approved", "rejected", "cancelled", "completed", "no_show"], default: "pending", index: true },
    notes: String,
    adminNote: String,
    ...demoFlag,
  },
  opts
);
ReservationSchema.index({ date: 1, table: 1, status: 1 });
export const Reservation = model("Reservation", ReservationSchema);

/* ---------------- Reviews / Contact ---------------- */
const ReviewSchema = new Schema(
  {
    customer: { type: oid, ref: "Customer" },
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, maxlength: 1000 },
    approved: { type: Boolean, default: false, index: true },
    ...demoFlag,
  },
  opts
);
export const Review = model("Review", ReviewSchema);

const ContactMessageSchema = new Schema(
  { name: { type: String, required: true }, email: String, phone: String, subject: String, message: { type: String, required: true, maxlength: 3000 }, read: { type: Boolean, default: false }, ...demoFlag },
  opts
);
export const ContactMessage = model("ContactMessage", ContactMessageSchema);

/* ---------------- Analytics ---------------- */
const VisitorSessionSchema = new Schema(
  {
    visitorId: { type: String, required: true, index: true }, // anonymous random id from cookie
    sessionId: { type: String, required: true, unique: true },
    device: { type: String, enum: ["mobile", "tablet", "desktop", "unknown"], default: "unknown" },
    browser: String,
    source: { type: String, default: "direct" },
    medium: String,
    campaign: String,
    referrerHost: String,
    landingPath: String,
    pageViews: { type: Number, default: 0 },
    isDemo: { type: Boolean, default: false, index: true },
    firstSeenAt: { type: Date, default: Date.now, index: true },
    lastSeenAt: { type: Date, default: Date.now },
  },
  opts
);
export const VisitorSession = model("VisitorSession", VisitorSessionSchema);

const AnalyticsEventSchema = new Schema(
  {
    type: { type: String, required: true, index: true }, // page_view, menu_view, item_view, add_to_cart, checkout_start, order_placed, purchase, whatsapp_click, contact_submit, coupon_used, reservation_submit, file_download, search
    visitorId: { type: String, index: true },
    sessionId: { type: String, index: true },
    path: String,
    refId: String, // e.g. menu item id / order id
    value: Number,
    meta: Schema.Types.Mixed,
    at: { type: Date, default: Date.now, index: true },
    isDemo: { type: Boolean, default: false, index: true },
  },
  { versionKey: false }
);
AnalyticsEventSchema.index({ type: 1, at: -1 });
export const AnalyticsEvent = model("AnalyticsEvent", AnalyticsEventSchema);

/* ---------------- Notifications / Media / Pixel ---------------- */
const NotificationSchema = new Schema(
  { type: { type: String, required: true }, title: { type: String, required: true }, body: String, link: String, refId: String, read: { type: Boolean, default: false, index: true }, ...demoFlag },
  opts
);
export const Notification = model("Notification", NotificationSchema);

const MediaLibrarySchema = new Schema(
  { publicId: { type: String, required: true, unique: true }, url: { type: String, required: true }, resourceType: { type: String, default: "image" }, format: String, bytes: Number, width: Number, height: Number, folder: String, tag: String, uploadedBy: String },
  opts
);
export const MediaLibrary = model("MediaLibrary", MediaLibrarySchema);

const PixelSettingsSchema = new Schema(
  {
    key: { type: String, default: "main", unique: true },
    pixelId: { type: String, default: "" },
    enabled: { type: Boolean, default: false },
    requireConsent: { type: Boolean, default: true },
    capiEnabled: { type: Boolean, default: false },
    testEventCode: String,
    lastTestAt: Date,
    lastTestResult: String,
  },
  opts
);
export const PixelSettings = model("PixelSettings", PixelSettingsSchema);

export type Settings = InferSchemaType<typeof SettingsSchema>;
