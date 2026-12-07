import { z } from "zod";
import { adminRoute, json, ok, fail, HttpError } from "@/lib/api";
import { Reservation } from "@/models";
import { findFreeTable } from "@/lib/reservations";
import { getSettings } from "@/lib/settings";
import { toMinutes } from "@/lib/utils";

const schema = z.object({
  status: z.enum(["pending", "approved", "rejected", "cancelled", "completed", "no_show"]).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  guests: z.number().int().min(1).max(30).optional(),
  adminNote: z.string().max(300).optional(),
});

/** Approve / reject / modify. Any change that affects time, party size or approval re-checks table availability. */
export const PUT = adminRoute<{ id: string }>("staff", async (req, { params }) => {
  const b = schema.parse(await json(req));
  const r = await Reservation.findById(params.id);
  if (!r) return fail("Not found", 404);
  const s = await getSettings();

  const date = b.date ?? r.date, time = b.time ?? r.time, guests = b.guests ?? r.guests;
  const nextStatus = b.status ?? r.status;
  const changed = date !== r.date || time !== r.time || guests !== r.guests;

  if ((changed || (b.status && ["pending", "approved"].includes(nextStatus) && !["pending", "approved"].includes(r.status))) && ["pending", "approved"].includes(nextStatus)) {
    const start = toMinutes(time), end = start + s.reservation.slotMinutes;
    const table = await findFreeTable({ date, startMinutes: start, endMinutes: end, guests, excludeReservation: String(r._id), demo: !!r.isDemo });
    if (!table) throw new HttpError("No table available for that date, time and party size", 409);
    r.date = date; r.time = time; r.guests = guests; r.startMinutes = start; r.endMinutes = end; r.table = table._id as any;
  }
  if (b.status) r.status = b.status;
  if (b.adminNote !== undefined) r.adminNote = b.adminNote;
  await r.save();
  return ok({ row: JSON.parse(JSON.stringify(r)) });
});
