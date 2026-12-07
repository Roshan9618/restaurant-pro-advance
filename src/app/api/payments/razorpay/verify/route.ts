import { publicRoute, json, ok, HttpError } from "@/lib/api";
import { verifyPaymentSchema } from "@/lib/validators";
import { verifyRazorpaySignature } from "@/lib/payments";
import { Order, Payment } from "@/models";
import { notifyAdmin } from "@/lib/notify";

/**
 * Marks an online payment successful ONLY after the Razorpay signature is verified on the server.
 * Idempotent: repeated calls do not double-notify.
 */
export const POST = publicRoute({ name: "rzp-verify", limit: 20, windowSec: 300 }, async (req) => {
  const b = verifyPaymentSchema.parse(await json(req));
  const payment = await Payment.findOne({ order: b.orderId, provider: "razorpay", providerOrderId: b.razorpay_order_id });
  if (!payment) throw new HttpError("Payment record not found", 404);

  if (!verifyRazorpaySignature(b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature)) {
    await Payment.updateOne({ _id: payment._id, status: { $ne: "paid" } }, { status: "failed", failureReason: "signature_mismatch" });
    await Order.updateOne({ _id: b.orderId, paymentStatus: "pending" }, { paymentStatus: "failed" });
    throw new HttpError("Payment verification failed", 400);
  }

  const claimed = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $ne: "paid" } },
    { status: "paid", providerPaymentId: b.razorpay_payment_id, signatureVerified: true },
    { new: true }
  );
  if (claimed) {
    const order = await Order.findOneAndUpdate(
      { _id: b.orderId },
      { paymentStatus: "paid", status: "confirmed", $push: { statusHistory: { status: "confirmed", by: "payment" } } },
      { new: true }
    );
    if (order) {
      await notifyAdmin({ type: "order", title: `New paid order ${order.orderNumber}`, body: `${order.customerSnapshot?.name} • ₹${order.total} (online)`, link: "/admin/orders", refId: String(order._id), isDemo: order.isDemo });
    }
  }
  return ok({ verified: true });
});
