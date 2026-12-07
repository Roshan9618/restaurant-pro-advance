"use client";
import { useCallback, useEffect, useState } from "react";
import { api, dt } from "@/lib/client/admin";
import { Field, Modal, PageHeader, Pager, Status, Table, useToast } from "@/components/admin/ui";

type Tab = "reservations" | "tables" | "timings";

export default function Reservations() {
  const [tab, setTab] = useState<Tab>("reservations");
  return (
    <div>
      <PageHeader title="Reservations" />
      <div className="mb-5 flex gap-2">{(["reservations", "tables", "timings"] as Tab[]).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-full border px-4 py-1.5 text-sm capitalize ${tab === t ? "border-brand-500 bg-brand-500 text-white" : "border-[rgb(var(--line))]"}`}>{t === "timings" ? "Available timings" : t === "tables" ? "Tables & capacity" : "Bookings"}</button>)}</div>
      {tab === "reservations" && <List />}{tab === "tables" && <Tables />}{tab === "timings" && <Timings />}
    </div>
  );
}

function List() {
  const [rows, setRows] = useState<any[]>([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [q, setQ] = useState(""); const [status, setStatus] = useState(""); const [date, setDate] = useState("");
  const [edit, setEdit] = useState<any | null>(null);
  const { toast, node } = useToast();

  const load = useCallback(async (page = 1) => {
    const p = new URLSearchParams({ page: String(page) }); if (q) p.set("q", q); if (status) p.set("status", status); if (date) p.set("date", date);
    const r = await api<any>(`/api/admin/reservations?${p}`);
    if (r.ok) { setRows(r.rows); setMeta({ page: r.page, pages: r.pages, total: r.total }); }
  }, [q, status, date]);
  useEffect(() => { const t = setTimeout(() => load(1), 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { const h = () => load(meta.page); window.addEventListener("rp-admin-new", h); return () => window.removeEventListener("rp-admin-new", h); }, [load, meta.page]);

  const act = async (id: string, body: any) => {
    const r = await api<any>(`/api/admin/reservations/${id}`, { method: "PUT", body });
    toast(r.ok, r.ok ? "Reservation updated" : r.error || "Failed"); if (r.ok) { load(meta.page); setEdit(null); }
  };

  return (<>
    <div className="mb-4 flex flex-wrap gap-2">
      <input className="input w-60" placeholder="Search name or phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
      <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">All statuses</option>{["pending", "approved", "rejected", "cancelled", "completed", "no_show"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</select>
      <input type="date" className="input w-auto" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
    </div>
    <Table head={["Guest", "Date & time", "Guests", "Table", "Status", "Actions"]} empty="No reservations found.">
      {rows.map((r) => (
        <tr key={r._id}>
          <td className="px-4 py-3 font-semibold">{r.name}<p className="muted text-xs font-normal">{r.phone}{r.email ? ` · ${r.email}` : ""}</p>{r.notes && <p className="muted text-xs font-normal">“{r.notes}”</p>}</td>
          <td className="px-4 py-3">{r.date}<p className="muted text-xs">{r.time}</p></td>
          <td className="px-4 py-3">{r.guests}</td>
          <td className="px-4 py-3">{r.table?.name ?? "—"}</td>
          <td className="px-4 py-3"><Status s={r.status} /></td>
          <td className="px-4 py-3"><div className="flex flex-wrap gap-1.5">
            {r.status === "pending" && <><button className="btn-primary btn-sm" onClick={() => act(r._id, { status: "approved" })}>Approve</button><button className="btn-danger btn-sm" onClick={() => act(r._id, { status: "rejected" })}>Reject</button></>}
            {r.status === "approved" && <><button className="btn-ghost btn-sm" onClick={() => act(r._id, { status: "completed" })}>Completed</button><button className="btn-ghost btn-sm" onClick={() => act(r._id, { status: "no_show" })}>No-show</button></>}
            {["pending", "approved"].includes(r.status) && <button className="btn-ghost btn-sm" onClick={() => setEdit(r)}>Modify</button>}
          </div></td>
        </tr>
      ))}
    </Table>
    <Pager {...meta} onPage={load} />
    {edit && <EditModal r={edit} onClose={() => setEdit(null)} onSave={(b) => act(edit._id, b)} />}
    {node}
  </>);
}

function EditModal({ r, onClose, onSave }: { r: any; onClose: () => void; onSave: (b: any) => void }) {
  const [f, setF] = useState({ date: r.date, time: r.time, guests: r.guests, adminNote: r.adminNote ?? "" });
  return (
    <Modal title={`Modify – ${r.name}`} onClose={onClose}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3"><Field label="Date"><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field><Field label="Time"><input type="time" className="input" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field></div>
        <Field label="Guests"><input type="number" min={1} max={30} className="input" value={f.guests} onChange={(e) => setF({ ...f, guests: Number(e.target.value) })} /></Field>
        <Field label="Internal note"><textarea className="input" maxLength={300} value={f.adminNote} onChange={(e) => setF({ ...f, adminNote: e.target.value })} /></Field>
        <p className="muted text-xs">Availability is re-checked on save so bookings cannot overlap.</p>
        <button className="btn-primary" onClick={() => onSave(f)}>Save changes</button>
      </div>
    </Modal>
  );
}

function Tables() {
  const [rows, setRows] = useState<any[]>([]);
  const [f, setF] = useState({ name: "", capacity: 2 });
  const { toast, node } = useToast();
  const load = useCallback(() => api<any>("/api/admin/tables?limit=100").then((r) => r.ok && setRows(r.rows)), []);
  useEffect(() => { load(); }, [load]);
  const add = async (e: React.FormEvent) => { e.preventDefault(); const r = await api<any>("/api/admin/tables", { method: "POST", body: f }); toast(r.ok, r.ok ? "Table added" : r.error); if (r.ok) { setF({ name: "", capacity: 2 }); load(); } };
  const patch = async (id: string, body: any) => { const r = await api<any>(`/api/admin/tables/${id}`, { method: "PUT", body }); toast(r.ok, r.ok ? "Saved" : r.error); load(); };
  const del = async (id: string) => { if (!confirm("Delete this table?")) return; const r = await api<any>(`/api/admin/tables/${id}`, { method: "DELETE" }); toast(r.ok, r.ok ? "Deleted" : r.error); load(); };
  return (<>
    <form onSubmit={add} className="card mb-4 flex flex-wrap items-end gap-3 p-4"><Field label="Table name"><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="T1" /></Field><Field label="Seats"><input type="number" min={1} max={30} className="input w-24" value={f.capacity} onChange={(e) => setF({ ...f, capacity: Number(e.target.value) })} /></Field><button className="btn-primary">Add table</button></form>
    <Table head={["Table", "Capacity", "Active", ""]} empty="No tables yet – add one so customers can book.">
      {rows.map((t) => <tr key={t._id}><td className="px-4 py-3 font-semibold">{t.name}</td><td className="px-4 py-3"><input type="number" min={1} className="input w-20 py-1.5" defaultValue={t.capacity} onBlur={(e) => Number(e.target.value) !== t.capacity && patch(t._id, { capacity: Number(e.target.value) })} aria-label="Capacity" /></td><td className="px-4 py-3"><input type="checkbox" checked={t.active} onChange={(e) => patch(t._id, { active: e.target.checked })} aria-label="Active" /></td><td className="px-4 py-3"><button className="text-sm text-red-600" onClick={() => del(t._id)}>Delete</button></td></tr>)}
    </Table>{node}
  </>);
}

function Timings() {
  const [s, setS] = useState<any>(null);
  const { toast, node } = useToast();
  useEffect(() => { api<any>("/api/admin/settings").then((r) => r.ok && setS(r.settings.reservation)); }, []);
  if (!s) return <div className="card h-40 animate-pulse" />;
  const save = async (e: React.FormEvent) => { e.preventDefault(); const r = await api<any>("/api/admin/settings", { method: "PUT", body: { reservation: s } }); toast(r.ok, r.ok ? "Timings saved" : r.error || "Only the owner can change this"); };
  const n = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: Number(e.target.value) });
  return (
    <form onSubmit={save} className="card grid max-w-2xl gap-4 p-5 sm:grid-cols-2">
      <Field label="First booking time"><input type="time" className="input" value={s.openTime} onChange={(e) => setS({ ...s, openTime: e.target.value })} /></Field>
      <Field label="Last seating ends by"><input type="time" className="input" value={s.closeTime} onChange={(e) => setS({ ...s, closeTime: e.target.value })} /></Field>
      <Field label="Slot interval (minutes)"><input type="number" min={15} step={15} className="input" value={s.slotStepMinutes} onChange={n("slotStepMinutes")} /></Field>
      <Field label="Dining duration (minutes)" hint="A table is blocked for this long after the start time."><input type="number" min={30} step={15} className="input" value={s.slotMinutes} onChange={n("slotMinutes")} /></Field>
      <Field label="Bookable days ahead"><input type="number" min={1} max={365} className="input" value={s.maxAdvanceDays} onChange={n("maxAdvanceDays")} /></Field>
      <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" checked={s.autoApprove} onChange={(e) => setS({ ...s, autoApprove: e.target.checked })} /> Auto-approve when a table is free</label>
      <div className="sm:col-span-2"><button className="btn-primary">Save timings</button></div>{node}
    </form>
  );
}
