import { z } from "zod";
import { adminRoute, json, ok, fail, HttpError } from "@/lib/api";
import { Coupon, Order, Payment, ORDER_STATUSES } from "@/models";
import { razorpayClient } from "@/lib/payments";

const schema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  cancelReason: z.string().max(300).optional(),
  paymentStatus: z.enum(["unpaid", "paid"]).optional(), // manual settle for COD / pay-at-restaurant only
  refundAmount: z.number().positive().optional(),
});

const FLOW: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["out_for_delivery", "delivered", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export const GET = adminRoute<{ id: string }>("staff", async (_req, { params }) => {
  const o = await Order.findById(params.id).populate("customer", "name email phone").lean();
  if (!o) return fail("Not found", 404);
  return ok({ order: JSON.parse(JSON.stringify(o)) });
});

export const PUT = adminRoute<{ id: string }>("staff", async (req, { params }, admin) => {
  const b = schema.parse(await json(req));
  const order = await Order.findById(params.id);
  if (!order) return fail("Not found", 404);

  if (b.status && b.status !== order.status) {
    if (!FLOW[order.status].includes(b.status)) throw new HttpError(`Cannot move an order from ${order.status} to ${b.status}`);
    if (order.type === "takeaway" && b.status === "out_for_delivery") throw new HttpError("Takeaway orders cannot be out for delivery");
    if (order.paymentMethod === "razorpay" && order.paymentStatus !== "paid" && b.status !== "cancelled") throw new HttpError("Online payment has not been verified for this order");
    order.status = b.status;
    order.statusHistory.push({ status: b.status, by: admin.name } as any);
    if (b.status === "cancelled") {
      order.cancelReason = b.cancelReason;
      if (order.couponCode) await Coupon.updateOne({ code: order.couponCode, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
    }
    // COD / pay-at-restaurant are settled when handed over.
    if (b.status === "delivered" && order.paymentMethod !== "razorpay") order.paymentStatus = "paid";
  }
  if (b.paymentStatus && order.paymentMethod !== "razorpay") order.paymentStatus = b.paymentStatus;

  if (b.refundAmount) {
    if (admin.role === "staff") throw new HttpError("Only a manager can issue refunds", 403);
    const refundable = order.total - (order.refundedAmount ?? 0);
    if (b.refundAmount > refundable) throw new HttpError(`Maximum refundable amount is ${refundable}`);
    if (order.paymentMethod === "razorpay") {
      const pay = await Payment.findOne({ order: order._id, status: { $in: ["paid", "refunded"] } });
      if (!pay?.providerPaymentId) throw new HttpError("No captured payment found to refund");
      await (razorpayClient().payments as any).refund(pay.providerPaymentId, { amount: Math.round(b.refundAmount * 100), notes: { order: order.orderNumber } });
    } else if (order.paymentStatus !== "paid") {
      throw new HttpError("This order has not been paid, nothing to refund");
    }
    order.refundedAmount = (order.refundedAmount ?? 0) + b.refundAmount;
    order.paymentStatus = order.refundedAmount >= order.total ? "refunded" : "partially_refunded";
  }
  await order.save();
  return ok({ order: JSON.parse(JSON.stringify(order)) });
});
