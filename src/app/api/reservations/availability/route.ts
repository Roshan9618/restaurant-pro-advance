import { publicRoute, ok, fail } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { buildSlots, findFreeTable } from "@/lib/reservations";
import { toMinutes } from "@/lib/utils";
import { TZ, todayStr } from "@/lib/dates";

function nowMinutesInTz() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === "hour")?.value);
  const m = Number(parts.find((p) => p.type === "minute")?.value);
  return h * 60 + m;
}

export const GET = publicRoute({ name: "availability", limit: 60 }, async (req) => {
  const date = req.nextUrl.searchParams.get("date") || "";
  const guests = Number(req.nextUrl.searchParams.get("guests") || 2);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !(guests >= 1 && guests <= 30)) return fail("Invalid date or guests");
  const s = await getSettings();
  const r = s.reservation;
  const slots = buildSlots(r.openTime, r.closeTime, r.slotStepMinutes, r.slotMinutes);
  const cutoff = date === todayStr() ? nowMinutesInTz() + 30 : -1;
  const out = await Promise.all(
    slots.map(async (t) => {
      if (toMinutes(t) < cutoff) return { time: t, available: false };
      const table = await findFreeTable({ date, startMinutes: toMinutes(t), endMinutes: toMinutes(t) + r.slotMinutes, guests, demo: !!s.demoMode });
      return { time: t, available: !!table };
    })
  );
  return ok({ slots: out });
});
