import { adminRoute, ok } from "@/lib/api";
import { demoScope } from "@/lib/scope";
import { resolveRange, startOfMonth, startOfToday } from "@/lib/dates";
import { dashboardOverview } from "@/lib/metrics";
import { Order } from "@/models";

export const GET = adminRoute("staff", async (req) => {
  const sp = req.nextUrl.searchParams;
  const { filter, demo } = await demoScope();
  const range = resolveRange(sp.get("range") || "30d", sp.get("from"), sp.get("to"));
  const today = { from: startOfToday(), to: new Date(+startOfToday() + 86400000) };
  const month = { from: startOfMonth(), to: new Date(Date.now() + 1) };
  const data = await dashboardOverview(range, filter, today, month);
  const recent = await Order.find({ ...filter }).sort({ createdAt: -1 }).limit(8).select("orderNumber status total customerSnapshot.name createdAt paymentMethod").lean();
  return ok({ ...data, recentOrders: JSON.parse(JSON.stringify(recent)), demoMode: demo, range: { from: range.from, to: range.to } });
});
