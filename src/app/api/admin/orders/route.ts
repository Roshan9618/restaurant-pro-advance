import { adminRoute, ok, escapeRegex } from "@/lib/api";
import { Order, OrderItem } from "@/models";
import { demoScope } from "@/lib/scope";
import { resolveRange } from "@/lib/dates";
import { toCsv } from "@/lib/utils";

export const GET = adminRoute("staff", async (req) => {
  const sp = req.nextUrl.searchParams;
  const { filter } = await demoScope();
  const q: any = { ...filter };
  if (sp.get("status")) q.status = sp.get("status");
  if (sp.get("payment")) q.paymentMethod = sp.get("payment");
  if (sp.get("paymentStatus")) q.paymentStatus = sp.get("paymentStatus");
  if (sp.get("type")) q.type = sp.get("type");
  if (sp.get("range")) {
    const r = resolveRange(sp.get("range"), sp.get("from"), sp.get("to"));
    q.createdAt = { $gte: r.from, $lt: r.to };
  }
  const search = sp.get("q")?.trim();
  if (search) {
    const re = new RegExp(escapeRegex(search), "i");
    q.$or = [{ orderNumber: re }, { "customerSnapshot.name": re }, { "customerSnapshot.phone": re }, { "customerSnapshot.email": re }];
  }

  if (sp.get("format") === "csv") {
    const rows = await Order.find(q).sort({ createdAt: -1 }).limit(10000).lean();
    const csv = toCsv(
      rows.map((o) => ({
        order_number: o.orderNumber, date: new Date(o.createdAt as any).toISOString(), customer: o.customerSnapshot?.name, phone: o.customerSnapshot?.phone,
        type: o.type, status: o.status, payment_method: o.paymentMethod, payment_status: o.paymentStatus,
        subtotal: o.subtotal, discount: o.discount, tax: o.taxAmount, delivery: o.deliveryCharge, total: o.total, refunded: o.refundedAmount, coupon: o.couponCode ?? "",
      }))
    );
    return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="orders-${Date.now()}.csv"` } });
  }

  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Number(sp.get("limit")) || 20);
  const [rows, total] = await Promise.all([Order.find(q).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Order.countDocuments(q)]);
  const items = await OrderItem.find({ order: { $in: rows.map((r) => r._id) } }).lean();
  const byOrder = new Map<string, any[]>();
  items.forEach((i) => byOrder.set(String(i.order), [...(byOrder.get(String(i.order)) ?? []), i]));
  return ok({ rows: JSON.parse(JSON.stringify(rows.map((r) => ({ ...r, items: byOrder.get(String(r._id)) ?? [] })))), total, page, pages: Math.ceil(total / limit) });
});
