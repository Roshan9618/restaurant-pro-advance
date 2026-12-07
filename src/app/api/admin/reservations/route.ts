import { adminRoute, ok, escapeRegex } from "@/lib/api";
import { Reservation } from "@/models";
import { demoScope } from "@/lib/scope";

export const GET = adminRoute("staff", async (req) => {
  const sp = req.nextUrl.searchParams;
  const { filter } = await demoScope();
  const q: any = { ...filter };
  if (sp.get("status")) q.status = sp.get("status");
  if (sp.get("date")) q.date = sp.get("date");
  const search = sp.get("q")?.trim();
  if (search) q.$or = [{ name: new RegExp(escapeRegex(search), "i") }, { phone: new RegExp(escapeRegex(search), "i") }];
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = 20;
  const [rows, total] = await Promise.all([
    Reservation.find(q).sort({ date: -1, startMinutes: 1 }).skip((page - 1) * limit).limit(limit).populate("table", "name capacity").lean(),
    Reservation.countDocuments(q),
  ]);
  return ok({ rows: JSON.parse(JSON.stringify(rows)), total, page, pages: Math.ceil(total / limit) });
});
