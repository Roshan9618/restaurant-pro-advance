import crypto from "crypto";
import Razorpay from "razorpay";
import { HttpError } from "./api";

export function razorpayClient() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) throw new HttpError("Online payments are not configured", 503);
  return new Razorpay({ key_id, key_secret });
}

/** HMAC-SHA256(order_id|payment_id, key_secret) compared in constant time. */
export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature || "");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Verify webhook body signature (X-Razorpay-Signature) with the webhook secret. */
export function verifyWebhookSignature(rawBody: string, signature: string, webhookSecret: string) {
  const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature || "");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
