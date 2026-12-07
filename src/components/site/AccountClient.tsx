"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { money, STATUS_LABEL } from "@/lib/utils";

const post = (url: string, body: unknown, method = "POST") =>
  fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json()).catch(() => ({ ok: false, error: "Network error" }));

export default function AccountClient() {
  const [me, setMe] = useState<any | undefined>(undefined);
  const refresh = useCallback(() => fetch("/api/auth/me").then((r) => r.json()).then((r) => setMe(r.customer ?? null)), []);
  useEffect(() => { refresh(); }, [refresh]);

  if (me === undefined) return <div className="card h-48 animate-pulse" />;
  if (!me) return <AuthForms onDone={refresh} />;
  return <Dashboard me={me} onLogout={async () => { await post("/api/auth/logout", {}); setMe(null); }} onChange={refresh} />;
}

function AuthForms({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const body = mode === "login" ? { email: f.email, password: f.password } : { ...f, phone: f.phone || undefined };
    const r = await post(`/api/auth/${mode}`, body);
    setBusy(false);
    r.ok ? onDone() : setErr(r.error || "Something went wrong");
  };
  return (
    <div className="mx-auto max-w-md">
      <h1 className="h-display text-3xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
      <form onSubmit={submit} className="card mt-6 space-y-3 p-6">
        {mode === "register" && <div><label className="label" htmlFor="ac-n">Name</label><input id="ac-n" className="input" required minLength={2} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></div>}
        <div><label className="label" htmlFor="ac-e">Email</label><input id="ac-e" type="email" className="input" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></div>
        {mode === "register" && <div><label className="label" htmlFor="ac-p">Phone</label><input id="ac-p" className="input" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></div>}
        <div><label className="label" htmlFor="ac-pw">Password</label><input id="ac-pw" type="password" className="input" required minLength={mode === "register" ? 8 : 1} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete={mode === "login" ? "current-password" : "new-password"} /></div>
        {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Log in" : "Register"}</button>
        <button type="button" className="muted w-full text-center text-sm underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setErr(""); }}>{mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}</button>
      </form>
    </div>
  );
}

function Dashboard({ me, onLogout, onChange }: { me: any; onLogout: () => void; onChange: () => void }) {
  const [tab, setTab] = useState<"orders" | "reservations" | "addresses" | "profile">("orders");
  const [hist, setHist] = useState<{ orders: any[]; reservations: any[] } | null>(null);
  useEffect(() => { fetch("/api/account/history").then((r) => r.json()).then((r) => r.ok && setHist(r)); }, []);
  const tabs = [["orders", "Orders"], ["reservations", "Reservations"], ["addresses", "Addresses"], ["profile", "Profile"]] as const;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="h-display text-3xl font-bold">Hi, {me.name}</h1><button className="btn-ghost btn-sm" onClick={onLogout}>Log out</button></div>
      <div className="mt-6 flex gap-2 overflow-x-auto" role="tablist">
        {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm ${tab === k ? "border-brand-500 bg-brand-500 text-white" : "border-[rgb(var(--line))]"}`}>{l}</button>)}
      </div>
      <div className="mt-6">
        {tab === "orders" && (!hist ? <div className="card h-32 animate-pulse" /> : !hist.orders.length ? <p className="muted">No orders yet. <Link href="/menu" className="text-brand-500 underline">Order now</Link></p> : (
          <ul className="card divide-y divide-[rgb(var(--line))]">
            {hist.orders.map((o) => (
              <li key={o._id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                <div><Link className="font-semibold text-brand-600 underline" href={`/order/${o.orderNumber}?t=${o.trackingToken}`}>{o.orderNumber}</Link><p className="muted text-xs">{new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} · {o.type}</p></div>
                <div className="text-right"><p className="font-semibold">{money(o.total)}</p><span className="badge bg-brand-50 text-brand-600">{STATUS_LABEL[o.status]}</span></div>
              </li>
            ))}
          </ul>
        ))}
        {tab === "reservations" && (!hist ? <div className="card h-32 animate-pulse" /> : !hist.reservations.length ? <p className="muted">No reservations yet. <Link href="/reservations" className="text-brand-500 underline">Book a table</Link></p> : (
          <ul className="card divide-y divide-[rgb(var(--line))]">{hist.reservations.map((r) => <li key={r._id} className="flex items-center justify-between p-4 text-sm"><span>{r.date} at {r.time} · {r.guests} guests</span><span className="badge bg-brand-50 capitalize text-brand-600">{r.status.replace("_", " ")}</span></li>)}</ul>
        ))}
        {tab === "addresses" && <Addresses />}
        {tab === "profile" && <Profile me={me} onSaved={onChange} />}
      </div>
    </div>
  );
}

function Addresses() {
  const [list, setList] = useState<any[]>([]);
  const [f, setF] = useState({ label: "Home", line1: "", line2: "", city: "", pincode: "" });
  const [err, setErr] = useState("");
  const load = useCallback(() => fetch("/api/account/addresses").then((r) => r.json()).then((r) => r.ok && setList(r.addresses)), []);
  useEffect(() => { load(); }, [load]);
  const add = async (e: React.FormEvent) => { e.preventDefault(); setErr(""); const r = await post("/api/account/addresses", { ...f, isDefault: !list.length }); if (r.ok) { setF({ label: "Home", line1: "", line2: "", city: "", pincode: "" }); load(); } else setErr(r.error); };
  const del = async (id: string) => { await fetch(`/api/account/addresses?id=${id}`, { method: "DELETE" }); load(); };
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <ul className="space-y-3">{list.map((a) => <li key={a._id} className="card flex items-start justify-between gap-3 p-4 text-sm"><div><p className="font-semibold">{a.label}{a.isDefault && <span className="badge ml-2 bg-brand-50 text-brand-600">Default</span>}</p><p className="muted">{[a.line1, a.line2, a.city, a.pincode].filter(Boolean).join(", ")}</p></div><button className="text-red-600" onClick={() => del(a._id)} aria-label="Delete address">Delete</button></li>)}{!list.length && <p className="muted text-sm">No saved addresses.</p>}</ul>
      <form onSubmit={add} className="card space-y-3 p-5"><h3 className="font-bold">Add address</h3>
        <input className="input" placeholder="Label (Home, Work)" value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} aria-label="Label" />
        <input className="input" placeholder="Address line *" required minLength={3} value={f.line1} onChange={(e) => setF({ ...f, line1: e.target.value })} aria-label="Address" />
        <input className="input" placeholder="Area" value={f.line2} onChange={(e) => setF({ ...f, line2: e.target.value })} aria-label="Area" />
        <div className="grid grid-cols-2 gap-3"><input className="input" placeholder="City" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} aria-label="City" /><input className="input" placeholder="Pincode" value={f.pincode} onChange={(e) => setF({ ...f, pincode: e.target.value })} aria-label="Pincode" /></div>
        {err && <p className="text-sm text-red-600">{err}</p>}<button className="btn-primary">Save address</button></form>
    </div>
  );
}

function Profile({ me, onSaved }: { me: any; onSaved: () => void }) {
  const [f, setF] = useState({ name: me.name || "", phone: me.phone || "", currentPassword: "", newPassword: "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const body: any = { name: f.name, phone: f.phone || undefined };
    if (f.newPassword) { body.currentPassword = f.currentPassword; body.newPassword = f.newPassword; }
    const r = await post("/api/account/profile", body, "PUT");
    setMsg({ ok: !!r.ok, t: r.ok ? "Profile updated" : r.error }); if (r.ok) { onSaved(); setF({ ...f, currentPassword: "", newPassword: "" }); }
  };
  return (
    <form onSubmit={save} className="card max-w-md space-y-3 p-5">
      <div><label className="label">Email</label><input className="input" value={me.email || ""} disabled /></div>
      <div><label className="label" htmlFor="pf-n">Name</label><input id="pf-n" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div><label className="label" htmlFor="pf-p">Phone</label><input id="pf-p" className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
      <details><summary className="cursor-pointer text-sm font-medium">Change password</summary>
        <div className="mt-3 space-y-3"><input type="password" className="input" placeholder="Current password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} autoComplete="current-password" /><input type="password" className="input" placeholder="New password (min 8)" minLength={8} value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} autoComplete="new-password" /></div></details>
      {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`} role="status">{msg.t}</p>}
      <button className="btn-primary">Save changes</button>
    </form>
  );
}
