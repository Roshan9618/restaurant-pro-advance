import { z } from "zod";

const phone = z.string().trim().regex(/^[+]?[0-9\s-]{8,15}$/, "Enter a valid phone number");
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const text = (max: number) => z.string().trim().max(max);

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  phone: phone.optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(100) });

export const cartLineSchema = z.object({
  itemId: objectId,
  quantity: z.number().int().min(1).max(50),
  portion: text(60).optional(),
  addonIds: z.array(objectId).max(15).optional(),
  customizations: z.array(z.object({ name: text(60), choice: text(60) })).max(10).optional(),
});

export const quoteSchema = z.object({
  items: z.array(cartLineSchema).min(1).max(60),
  type: z.enum(["delivery", "takeaway"]),
  couponCode: text(30).optional(),
});

export const placeOrderSchema = quoteSchema.extend({
  customer: z.object({ name: z.string().trim().min(2).max(80), phone, email: z.string().trim().email().optional().or(z.literal("")) }),
  address: z
    .object({ line1: text(200).min(3), line2: text(200).optional(), city: text(80).optional(), pincode: text(10).optional(), landmark: text(120).optional() })
    .optional(),
  paymentMethod: z.enum(["cod", "pay_at_restaurant", "razorpay"]),
  instructions: text(500).optional(),
  website: z.string().max(0).optional(), // honeypot – bots fill this
});

export const verifyPaymentSchema = z.object({
  orderId: objectId,
  razorpay_order_id: z.string().min(5).max(80),
  razorpay_payment_id: z.string().min(5).max(80),
  razorpay_signature: z.string().min(10).max(200),
});

export const reservationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone,
  email: z.string().trim().email().optional().or(z.literal("")),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  guests: z.number().int().min(1).max(30),
  notes: text(300).optional(),
  website: z.string().max(0).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: phone.optional().or(z.literal("")),
  subject: text(120).optional(),
  message: z.string().trim().min(5).max(3000),
  website: z.string().max(0).optional(),
});

export const reviewSchema = z.object({
  name: z.string().trim().min(2).max(60),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(1000),
  website: z.string().max(0).optional(),
});

export const trackEventSchema = z.object({
  type: z.enum(["page_view", "menu_view", "item_view", "add_to_cart", "checkout_start", "whatsapp_click", "contact_submit", "reservation_submit", "file_download", "search", "coupon_applied"]),
  visitorId: z.string().min(8).max(64),
  sessionId: z.string().min(8).max(64),
  path: z.string().max(300).optional(),
  refId: z.string().max(64).optional(),
  value: z.number().optional(),
  utm: z.object({ source: z.string().max(80).optional(), medium: z.string().max(80).optional(), campaign: z.string().max(120).optional() }).optional(),
  referrer: z.string().max(300).optional(),
});

export const addressSchema = z.object({
  label: text(30).optional(),
  line1: text(200).min(3),
  line2: text(200).optional(),
  city: text(80).optional(),
  state: text(80).optional(),
  pincode: text(10).optional(),
  landmark: text(120).optional(),
  isDefault: z.boolean().optional(),
});

export { objectId };
