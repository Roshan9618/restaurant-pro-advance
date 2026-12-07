import { adminRoute, ok, fail } from "@/lib/api";
import { Customer, Order, OrderItem, Reservation } from "@/models";
import { demoScope, REVENUE_MATCH } from "@/lib/scope";
import { TZ, bucketFormat, resolveRange } from "@/lib/dates";
import { toCsv } from "@/lib/utils";

const r2 = (n: number) => Math.round((n ?? 0) * 100) / 100;

/** GET /api/admin/reports?type=daily|monthly|food|customers|orders|reservations&range=30d[&format=csv] */
export const GET = adminRoute("manager", async (req) => {
  const sp = req.nextUrl.searchParams;
  const type = sp.get("type") || "daily";
  const { filter } = await demoScope();
  const range = resolveRange(sp.get("range") || "30d", sp.get("from"), sp.get("to"));
  const time = { $gte: range.from, $lt: range.to };
  let rows: Record<string, any>[] = [];

  if (type === "daily" || type === "monthly") {
    const fmt = bucketFormat(type === "daily" ? "day" : "month");
    const agg = await Order.aggregate([
      { $match: { ...filter, ...REVENUE_MATCH, createdAt: time } },
      { $group: { _id: { $dateToString: { format: fmt, date: "$createdAt", timezone: TZ } }, orders: { $sum: 1 }, gross_sales: { $sum: "$subtotal" }, discounts: { $sum: "$discount" }, taxes: { $sum: "$taxAmount" }, delivery_charges: { $sum: "$deliveryCharge" }, refunds: { $sum: "$refundedAmount" } } },
      { $sort: { _id: 1 } },
    ]);
    rows = agg.map((a) => ({ [type === "daily" ? "date" : "month"]: a._id, orders: a.orders, gross_sales: r2(a.gross_sales), discounts: r2(a.discounts), taxes: r2(a.taxes), delivery_charges: r2(a.delivery_charges), refunds: r2(a.refunds), net_revenue: r2(a.gross_sales - a.discounts - a.refunds) }));
  } else if (type === "food") {
    const agg = await OrderItem.aggregate([
      { $lookup: { from: "orders", localField: "order", foreignField: "_id", as: "o" } }, { $unwind: "$o" },
      { $match: { "o.createdAt": time, "o.isDemo": filter.isDemo === true ? true : { $ne: true }, "o.status": { $ne: "cancelled" }, $or: [{ "o.paymentMethod": { $ne: "razorpay" } }, { "o.paymentStatus": { $in: ["paid", "refunded", "partially_refunded"] } }] } },
      { $group: { _id: "$name", quantity_sold: { $sum: "$quantity" }, revenue: { $sum: "$lineTotal" }, orders: { $addToSet: "$order" } } },
      { $project: { quantity_sold: 1, revenue: 1, orders: { $size: "$orders" } } }, { $sort: { quantity_sold: -1 } },
    ]);
    rows = agg.map((a) => ({ dish: a._id, quantity_sold: a.quantity_sold, orders: a.orders, revenue: r2(a.revenue) }));
  } else if (type === "customers") {
    const agg = await Order.aggregate([
      { $match: { ...filter, ...REVENUE_MATCH, createdAt: time } },
      { $group: { _id: "$customer", orders: { $sum: 1 }, spent: { $sum: { $subtract: ["$total", "$refundedAmount"] } }, last: { $max: "$createdAt" } } }, { $sort: { spent: -1 } }, { $limit: 1000 },
    ]);
    const cs = await Customer.find({ _id: { $in: agg.map((a) => a._id) } }).select("name email phone createdAt").lean();
    const m = new Map<string, any>(cs.map((c) => [String(c._id), c]));
    rows = agg.map((a) => { const c: any = m.get(String(a._id)); return { name: c?.name ?? "", email: c?.email ?? "", phone: c?.phone ?? "", orders: a.orders, total_spent: r2(a.spent), last_order: new Date(a.last).toISOString().slice(0, 10) }; });
  } else if (type === "orders") {
    const list = await Order.find({ ...filter, createdAt: time }).sort({ createdAt: -1 }).limit(10000).lean();
    rows = list.map((o) => ({ order_number: o.orderNumber, date: new Date(o.createdAt as any).toISOString(), customer: o.customerSnapshot?.name ?? "", type: o.type, status: o.status, payment_method: o.paymentMethod, payment_status: o.paymentStatus, subtotal: o.subtotal, discount: o.discount, tax: o.taxAmount, delivery: o.deliveryCharge, total: o.total, refunded: o.refundedAmount }));
  } else if (type === "reservations") {
    const list = await Reservation.find({ ...filter, createdAt: time }).sort({ date: -1 }).limit(10000).populate("table", "name").lean();
    rows = list.map((r: any) => ({ date: r.date, time: r.time, name: r.name, phone: r.phone, guests: r.guests, table: r.table?.name ?? "", status: r.status }));
  } else return fail("Unknown report type");

  if (sp.get("format") === "csv") {
    return new Response(toCsv(rows) || "No data", { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="report-${type}-${Date.now()}.csv"` } });
  }
  return ok({ rows, type });
});
