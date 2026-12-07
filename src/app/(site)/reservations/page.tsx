import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { todayStr } from "@/lib/dates";
import ReservationForm from "@/components/site/ReservationForm";

export const metadata: Metadata = { title: "Book a Table" };

export default async function Reservations() {
  const s = await getSettings();
  return (
    <div className="container-x max-w-2xl py-12">
      <h1 className="h-display text-4xl font-bold">Book a Table</h1>
      <p className="muted mt-2">Reserve your table at {s.name}. Our team will confirm your request shortly.</p>
      <ReservationForm minDate={todayStr()} maxDate={todayStr(s.reservation.maxAdvanceDays)} />
    </div>
  );
}
