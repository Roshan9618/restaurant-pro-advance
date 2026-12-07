import { adminRoute, json, ok } from "@/lib/api";
import { Notification, Order } from "@/models";
import { demoScope } from "@/lib/scope";

/** Polled by the admin UI (Vercel-compatible alternative to change streams). `since` = ISO timestamp of last poll. */
export const GET = adminRoute("staff", async (req) => {
  const { filter } = await demoScope();
  const since = req.nextUrl.searchParams.get("since");
  const [items, unread, pendingOrders] = await Promise.all([
    Notification.find({ ...filter, ...(since ? { createdAt: { $gt: new Date(since) } } : {}) }).sort({ createdAt: -1 }).limit(30).lean(),
    Notification.countDocuments({ ...filter, read: false }),
    Order.countDocuments({ ...filter, status: "pending", $or: [{ paymentMethod: { $ne: "razorpay" } }, { paymentStatus: "paid" }] }),
  ]);
  return ok({ items: JSON.parse(JSON.stringify(items)), unread, pendingOrders, now: new Date().toISOString() });
});

export const POST = adminRoute("staff", async (req) => {
  const b = await json<{ markAllRead?: boolean }>(req);
  if (b.markAllRead) await Notification.updateMany({ read: false }, { read: true });
  return ok({});
});
