import { publicRoute, json, ok, HttpError } from "@/lib/api";
import { reservationSchema } from "@/lib/validators";
import { getSettings } from "@/lib/settings";
import { Reservation, Customer, AnalyticsEvent } from "@/models";
import { buildSlots, findFreeTable } from "@/lib/reservations";
import { toMinutes } from "@/lib/utils";
import { getCustomerSession } from "@/lib/auth";
import { notifyAdmin } from "@/lib/notify";
import { todayStr } from "@/lib/dates";

export const POST = publicRoute({ name: "reservation", limit: 6, windowSec: 600 }, async (req) => {
  const b = reservationSchema.parse(await json(req));
  if (b.website) return ok({}); // honeypot
  const s = await getSettings();
  const r = s.reservation;

  const today = todayStr();
  const max = todayStr(r.maxAdvanceDays);
  if (b.date < today || b.date > max) throw new HttpError(`Please choose a date within the next ${r.maxAdvanceDays} days`);
  const slots = buildSlots(r.openTime, r.closeTime, r.slotStepMinutes, r.slotMinutes);
  if (!slots.includes(b.time)) throw new HttpError("That time is outside our reservation hours");

  const startMinutes = toMinutes(b.time);
  const endMinutes = startMinutes + r.slotMinutes;

  // Capacity + overlap check, then insert. A unique index would be needed for strict race-proofing;
  // we re-check after insert and roll back if another request grabbed the same table.
  const table = await findFreeTable({ date: b.date, startMinutes, endMinutes, guests: b.guests, demo: !!s.demoMode });
  if (!table) throw new HttpError("Sorry, no table is available for that time and party size. Please try another slot.", 409);

  const session = await getCustomerSession(req);
  const doc = await Reservation.create({
    customer: session?.sub,
    name: b.name, phone: b.phone, email: b.email || undefined,
    date: b.date, time: b.time, startMinutes, endMinutes, guests: b.guests,
    table: table._id, notes: b.notes,
    status: r.autoApprove ? "approved" : "pending",
    isDemo: !!s.demoMode,
  });
  const clash = await Reservation.countDocuments({ _id: { $ne: doc._id }, table: table._id, date: b.date, status: { $in: ["pending", "approved"] }, startMinutes: { $lt: endMinutes }, endMinutes: { $gt: startMinutes }, createdAt: { $lt: doc.createdAt } });
  if (clash) {
    await Reservation.deleteOne({ _id: doc._id });
    throw new HttpError("That table was just booked. Please try again.", 409);
  }
  await AnalyticsEvent.create({ type: "reservation_submit", path: "/reservations", refId: String(doc._id), isDemo: !!s.demoMode });
  await notifyAdmin({ type: "reservation", title: "New table reservation", body: `${b.name} • ${b.guests} guests • ${b.date} ${b.time}`, link: "/admin/reservations", refId: String(doc._id), isDemo: !!s.demoMode });
  return ok({ reservation: { id: String(doc._id), status: doc.status, date: doc.date, time: doc.time, guests: doc.guests } });
});
