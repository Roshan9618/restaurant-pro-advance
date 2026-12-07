import { adminRoute, json, ok, fail } from "@/lib/api";
import { Address, Customer, Order, Reservation } from "@/models";
import { REVENUE_MATCH } from "@/lib/scope";
import { z } from "zod";

export const GET = adminRoute<{ id: string }>("manager", async (_req, { params }) => {
  const c = await Customer.findById(params.id).lean();
  if (!c) return fail("Not found", 404);
  const [orders, reservations, addresses, agg] = await Promise.all([
    Order.find({ customer: c._id }).sort({ createdAt: -1 }).limit(50).select("orderNumber status total paymentMethod paymentStatus createdAt").lean(),
    Reservation.find({ customer: c._id }).sort({ date: -1 }).limit(20).lean(),
    Address.find({ customer: c._id }).lean(),
    Order.aggregate([{ $match: { customer: c._id, ...REVENUE_MATCH } }, { $group: { _id: null, orders: { $sum: 1 }, spent: { $sum: { $subtract: ["$total", "$refundedAmount"] } } } }]),
  ]);
  return ok({ customer: JSON.parse(JSON.stringify(c)), orders: JSON.parse(JSON.stringify(orders)), reservations: JSON.parse(JSON.stringify(reservations)), addresses: JSON.parse(JSON.stringify(addresses)), totalOrders: agg[0]?.orders ?? 0, totalSpent: agg[0]?.spent ?? 0 });
});

export const PUT = adminRoute<{ id: string }>("manager", async (req, { params }) => {
  const b = z.object({ blocked: z.boolean() }).parse(await json(req));
  await Customer.updateOne({ _id: params.id }, { blocked: b.blocked });
  return ok({});
});
