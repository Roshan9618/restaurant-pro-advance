import { adminRoute, ok, escapeRegex } from "@/lib/api";
import { Customer, Order } from "@/models";
import { demoScope, REVENUE_MATCH } from "@/lib/scope";
import { toCsv } from "@/lib/utils";

/** Customer PII is only available to manager+ roles. */
export const GET = adminRoute("manager", async (req) => {
  const sp = req.nextUrl.searchParams;
  const { filter } = await demoScope();
  const q: any = { ...filter };
  if (sp.get("registered")) q.registered = sp.get("registered") === "true";
  const search = sp.get("q")?.trim();
  if (search) {
    const re = new RegExp(escapeRegex(search), "i");
    q.$or = [{ name: re }, { email: re }, { phone: re }];
  }
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = sp.get("format") === "csv" ? 5000 : 20;
  const sort = sp.get("sort") === "oldest" ? 1 : -1;
  const [rows, total] = await Promise.all([Customer.find(q).sort({ createdAt: sort }).skip((page - 1) * limit).limit(limit).lean(), Customer.countDocuments(q)]);

  const stats = await Order.aggregate([
    { $match: { customer: { $in: rows.map((r) => r._id) }, ...filter, ...REVENUE_MATCH } },
    { $group: { _id: "$customer", orders: { $sum: 1 }, spent: { $sum: { $subtract: ["$total", "$refundedAmount"] } }, last: { $max: "$createdAt" } } },
  ]);
  const map = new Map<string, any>(stats.map((s) => [String(s._id), s]));
  const data = rows.map((r) => ({ ...r, totalOrders: map.get(String(r._id))?.orders ?? 0, totalSpent: map.get(String(r._id))?.spent ?? 0, lastOrderAt: map.get(String(r._id))?.last ?? null }));

  if (sp.get("format") === "csv") {
    const csv = toCsv(data.map((c) => ({ name: c.name, email: c.email ?? "", phone: c.phone ?? "", registered: c.registered, orders: c.totalOrders, total_spent: c.totalSpent, joined: new Date(c.createdAt as any).toISOString() })));
    return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="customers-${Date.now()}.csv"` } });
  }
  return ok({ rows: JSON.parse(JSON.stringify(data)), total, page, pages: Math.ceil(total / limit) });
});
