import crypto from "crypto";
import { NextResponse } from "next/server";
import { publicRoute, json, ok, HttpError } from "@/lib/api";
import { placeOrderSchema } from "@/lib/validators";
import { computeTotals, evaluateCoupon, priceLines } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { getCustomerSession } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { Coupon, Customer, Order, OrderItem, Payment, AnalyticsEvent } from "@/models";
import { genOrderNumber } from "@/lib/utils";
import { razorpayClient } from "@/lib/payments";
import { notifyAdmin } from "@/lib/notify";

export const POST = publicRoute({ name: "place-order", limit: 10, windowSec: 600 }, async (req) => {
  const body = placeOrderSchema.parse(await json(req));
  if (body.website) return ok({ orderNumber: "ORD-OK" }); // honeypot: pretend success to bots

  const s = await getSettings();
  const demo = !!s.demoMode;
  if (body.type === "delivery" && !s.delivery.enabled) throw new HttpError("Delivery is currently unavailable");
  if (body.type === "takeaway" && !s.delivery.takeawayEnabled) throw new HttpError("Takeaway is currently unavailable");
  if (body.type === "delivery" && !body.address?.line1) throw new HttpError("Delivery address is required");
  const pm = body.paymentMethod;
  if (pm === "cod" && (!s.payments.codEnabled || body.type !== "delivery")) throw new HttpError("Cash on Delivery is not available for this order");
  if (pm === "pay_at_restaurant" && (!s.payments.payAtRestaurantEnabled || body.type !== "takeaway")) throw new HttpError("Pay at Restaurant is only available for takeaway");
  if (pm === "razorpay" && !s.payments.razorpayEnabled) throw new HttpError("Online payment is not enabled");

  const session = await getCustomerSession(req);
  const lines = await priceLines(body.items);
  const gross = lines.reduce((a, l) => a + l.lineTotal, 0);
  if (body.type === "delivery" && gross < (s.delivery.minOrder ?? 0)) throw new HttpError(`Minimum order for delivery is ${s.currencySymbol}${s.delivery.minOrder}`);
  const coupon = await evaluateCoupon(body.couponCode, gross, session?.sub);
  const totals = computeTotals(lines, coupon?.discount ?? 0, body.type, s);

  const orderNumber = genOrderNumber();
  const trackingToken = crypto.randomBytes(16).toString("hex");

  // Create the Razorpay order first (amount is computed server-side, never taken from the client).
  let rzp: { id: string } | null = null;
  if (pm === "razorpay") {
    rzp = (await razorpayClient().orders.create({ amount: Math.round(totals.total * 100), currency: s.currency, receipt: orderNumber, notes: { orderNumber } })) as any;
  }

  const email = body.customer.email || undefined;
  const order = await withTransaction(async (session_) => {
    const opt = session_ ? { session: session_ } : {};
    let customerId = session?.sub;
    if (!customerId) {
      const guest = await Customer.findOneAndUpdate(
        { phone: body.customer.phone, registered: false },
        { $set: { name: body.customer.name }, $setOnInsert: { isDemo: demo } },
        { upsert: true, new: true, ...opt }
      );
      customerId = String(guest._id);
    }
    if (coupon) {
      const claimed = await Coupon.findOneAndUpdate(
        { code: coupon.code, $or: [{ usageLimit: 0 }, { $expr: { $lt: ["$usedCount", "$usageLimit"] } }] },
        { $inc: { usedCount: 1 } },
        { new: true, ...opt }
      );
      if (!claimed) throw new HttpError("This coupon has reached its usage limit");
    }
    const [created] = await Order.create(
      [
        {
          orderNumber,
          trackingToken,
          customer: customerId,
          customerSnapshot: { name: body.customer.name, phone: body.customer.phone, email },
          type: body.type,
          address: body.type === "delivery" ? body.address : undefined,
          status: "pending",
          statusHistory: [{ status: "pending", by: "customer" }],
          paymentMethod: pm,
          paymentStatus: pm === "razorpay" ? "pending" : "unpaid",
          ...totals,
          couponCode: coupon?.code,
          instructions: body.instructions,
          isDemo: demo,
        },
      ],
      opt
    );
    await OrderItem.create(lines.map((l) => ({ ...l, order: created._id, isDemo: demo })), opt);
    await Payment.create(
      [{ order: created._id, provider: pm, providerOrderId: rzp?.id, amount: totals.total, currency: s.currency, status: "created", isDemo: demo }],
      opt
    );
    return created;
  });

  await AnalyticsEvent.create({ type: "order_placed", path: "/checkout", refId: String(order._id), value: totals.total, isDemo: demo, meta: { paymentMethod: pm } });
  if (coupon) await AnalyticsEvent.create({ type: "coupon_used", refId: coupon.code, value: coupon.discount, isDemo: demo });
  // Online orders notify admin only after payment verification; others notify immediately.
  if (pm !== "razorpay") {
    await notifyAdmin({ type: "order", title: `New order ${orderNumber}`, body: `${body.customer.name} • ${s.currencySymbol}${totals.total}`, link: "/admin/orders", refId: String(order._id), isDemo: demo });
  }

  return ok({
    orderId: String(order._id),
    orderNumber,
    trackingToken,
    total: totals.total,
    razorpay: rzp ? { keyId: process.env.RAZORPAY_KEY_ID, orderId: rzp.id, amount: Math.round(totals.total * 100), currency: s.currency } : null,
  });
});
