"use client";
import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { pixel, track } from "@/lib/client/track";

export default function ReservationForm({ minDate, maxDate }: { minDate: string; maxDate: string }) {
  const [f, setF] = useState({ name: "", phone: "", email: "", date: minDate, time: "", guests: 2, notes: "", website: "" });
  const [slots, setSlots] = useState<{ time: string; available: boolean }[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const [done, setDone] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoadingSlots(true);
    fetch(`/api/reservations/availability?date=${f.date}&guests=${f.guests}`).then((r) => r.json()).then((r) => {
      if (!alive) return;
      setSlots(r.ok ? r.slots : []);
      setF((p) => ({ ...p, time: r.ok && r.slots.some((s: any) => s.time === p.time && s.available) ? p.time : "" }));
    }).finally(() => alive && setLoadingSlots(false));
    return () => { alive = false; };
  }, [f.date, f.guests]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setState(null);
    if (!f.time) return setState({ ok: false, text: "Please pick an available time" });
    setBusy(true);
    const r = await fetch("/api/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, guests: Number(f.guests) }) }).then((r) => r.json()).catch(() => null);
    setBusy(false);
    if (r?.ok) { setDone(r.reservation); pixel("Lead", { content_name: "reservation" }); }
    else setState({ ok: false, text: r?.error || "Could not submit reservation" });
  };

  if (done) return (
    <div className="card mt-8 p-8 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
      <h2 className="mt-3 text-2xl font-bold">{done.status === "approved" ? "Table confirmed!" : "Request received"}</h2>
      <p className="muted mt-2">{done.guests} guests · {done.date} at {done.time}</p>
      <p className="muted mt-1 text-sm">{done.status === "approved" ? "See you soon." : "We'll confirm your reservation shortly."}</p>
    </div>
  );

  return (
    <form onSubmit={submit} className="card mt-8 space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="r-d">Date</label><input id="r-d" type="date" className="input" min={minDate} max={maxDate} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} required /></div>
        <div><label className="label" htmlFor="r-g">Guests</label><select id="r-g" className="input" value={f.guests} onChange={(e) => setF({ ...f, guests: Number(e.target.value) })}>{Array.from({ length: 20 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n === 1 ? "guest" : "guests"}</option>)}</select></div>
      </div>
      <div>
        <span className="label">Time</span>
        {loadingSlots ? <p className="muted text-sm">Checking availability…</p> : !slots.length ? <p className="muted text-sm">No slots available.</p> : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Available times">
            {slots.map((s) => <button type="button" key={s.time} disabled={!s.available} role="radio" aria-checked={f.time === s.time} onClick={() => setF({ ...f, time: s.time })} className={`rounded-xl border py-2 text-sm ${f.time === s.time ? "border-brand-500 bg-brand-500 text-white" : "border-[rgb(var(--line))]"} disabled:cursor-not-allowed disabled:line-through disabled:opacity-40`}>{s.time}</button>)}
          </div>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="r-n">Name *</label><input id="r-n" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={2} autoComplete="name" /></div>
        <div><label className="label" htmlFor="r-p">Phone *</label><input id="r-p" className="input" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} required autoComplete="tel" /></div>
      </div>
      <div><label className="label" htmlFor="r-e">Email</label><input id="r-e" type="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
      <div><label className="label" htmlFor="r-no">Special requests</label><textarea id="r-no" className="input" maxLength={300} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
      <input tabIndex={-1} autoComplete="off" className="hidden" aria-hidden value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
      {state && <p className="text-sm text-red-600" role="alert">{state.text}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Submitting…" : "Request reservation"}</button>
    </form>
  );
}
