import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { verifyWebhookSignature } from "@/lib/payments";
import { Order, Payment } from "@/models";
import { notifyAdmin } from "@/lib/notify";

/**
 * Razorpay webhook (backup path if the customer closes the tab after paying).
 * Configure in Razorpay Dashboard → Webhooks, events: payment.captured, payment.failed, refund.processed.
 * URL: https://YOUR-DOMAIN/api/payments/razorpay/webhook  – set RAZORPAY_WEBHOOK_SECRET.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ ok: false, error: "Webhook not configured" }, { status: 503 });
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature") || "", secret)) {
    return NextResponse.json({ ok: false, error: "Bad signature" }, { status: 400 });
  }
  await connectDB();
  const event = JSON.parse(raw);
  const entity = event?.payload?.payment?.entity;

  if (event.event === "payment.captured" && entity?.order_id) {
    const payment = await Payment.findOneAndUpdate(
      { providerOrderId: entity.order_id, status: { $ne: "paid" } },
      { status: "paid", providerPaymentId: entity.id, signatureVerified: true, method: entity.method },
      { new: true }
    );
    if (payment) {
      const order = await Order.findOneAndUpdate(
        { _id: payment.order, paymentStatus: { $ne: "paid" } },
        { paymentStatus: "paid", status: "confirmed", $push: { statusHistory: { status: "confirmed", by: "webhook" } } },
        { new: true }
      );
      if (order) await notifyAdmin({ type: "order", title: `New paid order ${order.orderNumber}`, body: `₹${order.total} (online)`, link: "/admin/orders", refId: String(order._id), isDemo: order.isDemo });
    }
  } else if (event.event === "payment.failed" && entity?.order_id) {
    const payment = await Payment.findOneAndUpdate({ providerOrderId: entity.order_id, status: "created" }, { status: "failed", failureReason: entity.error_description?.slice(0, 200) });
    if (payment) await Order.updateOne({ _id: payment.order, paymentStatus: "pending" }, { paymentStatus: "failed" });
  } else if (event.event === "refund.processed") {
    const ref = event?.payload?.refund?.entity;
    if (ref?.payment_id) {
      const payment = await Payment.findOne({ providerPaymentId: ref.payment_id });
      if (payment) {
        const amount = (ref.amount ?? 0) / 100;
        const order = await Order.findById(payment.order);
        if (order) {
          order.refundedAmount = Math.min(order.total, (order.refundedAmount ?? 0) + amount);
          order.paymentStatus = order.refundedAmount >= order.total ? "refunded" : "partially_refunded";
          await order.save();
        }
      }
    }
  }
  return NextResponse.json({ ok: true });
}
