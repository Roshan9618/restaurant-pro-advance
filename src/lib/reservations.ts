import { Reservation, Table } from "@/models";
import { toMinutes, fromMinutes } from "./utils";

export const BLOCKING = ["pending", "approved"];

/** Returns the smallest active table that fits `guests` and has no overlapping booking, or null. */
export async function findFreeTable(opts: { date: string; startMinutes: number; endMinutes: number; guests: number; excludeReservation?: string; demo?: boolean }) {
  const tables = await Table.find({ active: true, capacity: { $gte: opts.guests }, isDemo: opts.demo ? true : { $ne: true } }).sort({ capacity: 1 }).lean();
  if (!tables.length) return null;
  const overlapping = await Reservation.find({
    date: opts.date,
    status: { $in: BLOCKING },
    startMinutes: { $lt: opts.endMinutes },
    endMinutes: { $gt: opts.startMinutes },
    ...(opts.excludeReservation ? { _id: { $ne: opts.excludeReservation } } : {}),
  })
    .select("table")
    .lean();
  const busy = new Set<string>(overlapping.map((r) => String(r.table)));
  return tables.find((t) => !busy.has(String(t._id))) ?? null;
}

export function buildSlots(openTime: string, closeTime: string, step: number, duration: number) {
  const slots: string[] = [];
  for (let m = toMinutes(openTime); m + duration <= toMinutes(closeTime) + 1; m += step) slots.push(fromMinutes(m));
  return slots;
}
