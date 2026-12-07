import { publicRoute, ok, fail } from "@/lib/api";
import { Order, OrderItem, AnalyticsEvent } from "@/models";
import { getPixelSettings, getSettings } from "@/lib/settings";
import { sendCapiPurchase } from "@/lib/meta-capi";

/**
 * Customer order tracking. Access requires order number + (tracking token from the confirmation link OR the phone number used).
 * Also decides – atomically – whether the browser should fire the Meta Pixel Purchase event, so refreshes never duplicate it.
 */
export const GET = publicRoute({ name: "track", limit: 40, windowSec: 300 }, async (req) => {
  const sp = req.nextUrl.searchParams;
  const number = sp.get("number")?.trim().toUpperCase();
  const token = sp.get("t");
  const phone = sp.get("phone")?.replace(/\D/g, "");
  if (!number || (!token && !phone)) return fail("Order number and phone number are required", 400);

  const order = await Order.findOne({ orderNumber: number }).lean();
  const phoneOk = phone && order?.customerSnapshot?.phone?.replace(/\D/g, "").endsWith(phone.slice(-10));
  if (!order || !(token === order.trackingToken || phoneOk)) return fail("Order not found. Check your order number and phone.", 404);

  const items = await OrderItem.find({ order: order._id }).lean();

  // ---- Purchase pixel eligibility (server decides, claim is atomic) ----
  let firePurchase = false;
  if (token === order.trackingToken && !order.purchaseEventSent && order.status !== "cancelled") {
    const [s, p] = await Promise.all([getSettings(), getPixelSettings()]);
    const rule = s.payments?.purchaseEventRule;
    const verifiedOnline = order.paymentMethod === "razorpay" && order.paymentStatus === "paid";
    const offline = order.paymentMethod !== "razorpay";
    const eligible = verifiedOnline || (offline && (rule === "order_placed" || order.status !== "pending"));
    if (eligible && p.enabled && p.pixelId) {
      const claimed = await Order.findOneAndUpdate({ _id: order._id, purchaseEventSent: false }, { purchaseEventSent: true }, { new: true });
      if (claimed) {
        firePurchase = true;
        await AnalyticsEvent.create({ type: "purchase", refId: String(order._id), value: order.total, path: "/order", isDemo: !!order.isDemo });
        sendCapiPurchase({ eventId: String(order._id), value: order.total, currency: s.currency, email: order.customerSnapshot?.email, phone: order.customerSnapshot?.phone });
      }
    }
  }

  return ok({
    order: {
      orderNumber: order.orderNumber,
      status: order.status,
      statusHistory: order.statusHistory,
      type: order.type,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      subtotal: order.subtotal,
      discount: order.discount,
      taxAmount: order.taxAmount,
      deliveryCharge: order.deliveryCharge,
      total: order.total,
      couponCode: order.couponCode,
      createdAt: order.createdAt,
      address: order.address,
      customerName: order.customerSnapshot?.name,
      cancelReason: order.cancelReason,
    },
    items: items.map((i) => ({ name: i.name, portion: i.portion, quantity: i.quantity, lineTotal: i.lineTotal, addons: i.addons })),
    firePurchase,
    pixelEventId: String(order._id),
    currency: "INR",
  });
});
