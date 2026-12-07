"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/client/admin";
import { Field, Modal, PageHeader, Pager, Status, Table, inr, useToast } from "@/components/admin/ui";

const blank = { code: "", description: "", type: "percent", value: 10, maxDiscount: "", minOrder: 0, startsAt: "", expiresAt: "", usageLimit: 0, perCustomerLimit: 0, showOnSite: true, active: true };
const d = (v?: string) => (v ? new Date(v).toISOString().slice(0, 10) : "");

export default function Coupons() {
  const [rows, setRows] = useState<any[]>([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<any | null>(null);
  const [err, setErr] = useState("");
  const { toast, node } = useToast();

  const load = useCallback(async (page = 1) => {
    const r = await api<any>(`/api/admin/coupons?page=${page}&q=${encodeURIComponent(q)}`);
    if (r.ok) { setRows(r.rows); setMeta({ page: r.page, pages: r.pages, total: r.total }); }
  }, [q]);
  useEffect(() => { const t = setTimeout(() => load(1), 250); return () => clearTimeout(t); }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    const b = { ...edit, value: Number(edit.value), minOrder: Number(edit.minOrder) || 0, usageLimit: Number(edit.usageLimit) || 0, perCustomerLimit: Number(edit.perCustomerLimit) || 0, maxDiscount: edit.maxDiscount === "" || edit.maxDiscount == null ? undefined : Number(edit.maxDiscount), startsAt: edit.startsAt ? new Date(edit.startsAt) : null, expiresAt: edit.expiresAt ? new Date(edit.expiresAt + "T23:59:59") : null };
    if (b.type === "percent" && (b.value <= 0 || b.value > 100)) return setErr("Percentage must be between 1 and 100");
    const r = await api<any>(edit._id ? `/api/admin/coupons/${edit._id}` : "/api/admin/coupons", { method: edit._id ? "PUT" : "POST", body: b });
    if (r.ok) { setEdit(null); load(meta.page); toast(true, "Coupon saved"); } else setErr(r.error || "Failed");
  };
  const toggle = async (c: any) => { const r = await api<any>(`/api/admin/coupons/${c._id}`, { method: "PUT", body: { active: !c.active } }); toast(r.ok, r.ok ? (c.active ? "Deactivated" : "Activated") : r.error); load(meta.page); };
  const del = async (id: string) => { if (!confirm("Delete this coupon?")) return; const r = await api<any>(`/api/admin/coupons/${id}`, { method: "DELETE" }); toast(r.ok, r.ok ? "Deleted" : r.error); load(meta.page); };
  const expired = (c: any) => c.expiresAt && new Date(c.expiresAt) < new Date();

  return (
    <div>
      <PageHeader title="Coupons & Offers"><input className="input w-52" placeholder="Search code" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" /><button className="btn-primary" onClick={() => { setErr(""); setEdit({ ...blank }); }}><Plus className="h-4 w-4" /> New coupon</button></PageHeader>
      <Table head={["Code", "Discount", "Min order", "Expiry", "Used", "Status", ""]} empty="No coupons yet.">
        {rows.map((c) => (
          <tr key={c._id}>
            <td className="px-4 py-3"><span className="font-mono font-bold">{c.code}</span><p className="muted text-xs">{c.description}</p></td>
            <td className="px-4 py-3">{c.type === "percent" ? `${c.value}%${c.maxDiscount ? ` (max ${inr(c.maxDiscount)})` : ""}` : inr(c.value)}</td>
            <td className="px-4 py-3">{c.minOrder ? inr(c.minOrder) : "—"}</td>
            <td className="px-4 py-3 text-xs">{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("en-IN") : "Never"}{expired(c) && <span className="badge ml-1 bg-red-100 text-red-700">Expired</span>}</td>
            <td className="px-4 py-3">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
            <td className="px-4 py-3"><button onClick={() => toggle(c)} aria-label="Toggle active"><Status s={c.active ? "active" : "inactive"} /></button></td>
            <td className="px-4 py-3"><div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => { setErr(""); setEdit({ ...blank, ...c, maxDiscount: c.maxDiscount ?? "", startsAt: d(c.startsAt), expiresAt: d(c.expiresAt) }); }}>Edit</button><button className="text-red-600" onClick={() => del(c._id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button></div></td>
          </tr>
        ))}
      </Table>
      <Pager {...meta} onPage={load} />
      {edit && (
        <Modal title={edit._id ? "Edit coupon" : "New coupon"} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-2 gap-3"><Field label="Code *"><input className="input uppercase" required value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} /></Field>
              <Field label="Discount type"><select className="input" value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value })}><option value="percent">Percentage</option><option value="fixed">Fixed amount</option></select></Field></div>
            <Field label="Description (shown on website)"><input className="input" value={edit.description ?? ""} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <div className="grid grid-cols-3 gap-3"><Field label={edit.type === "percent" ? "Percent *" : "Amount (₹) *"}><input type="number" min={1} required className="input" value={edit.value} onChange={(e) => setEdit({ ...edit, value: e.target.value })} /></Field>
              {edit.type === "percent" && <Field label="Max discount (₹)"><input type="number" min={0} className="input" value={edit.maxDiscount} onChange={(e) => setEdit({ ...edit, maxDiscount: e.target.value })} /></Field>}
              <Field label="Min order (₹)"><input type="number" min={0} className="input" value={edit.minOrder} onChange={(e) => setEdit({ ...edit, minOrder: e.target.value })} /></Field></div>
            <div className="grid grid-cols-2 gap-3"><Field label="Starts"><input type="date" className="input" value={edit.startsAt} onChange={(e) => setEdit({ ...edit, startsAt: e.target.value })} /></Field><Field label="Expires"><input type="date" className="input" value={edit.expiresAt} onChange={(e) => setEdit({ ...edit, expiresAt: e.target.value })} /></Field></div>
            <div className="grid grid-cols-2 gap-3"><Field label="Total usage limit" hint="0 = unlimited"><input type="number" min={0} className="input" value={edit.usageLimit} onChange={(e) => setEdit({ ...edit, usageLimit: e.target.value })} /></Field><Field label="Per-customer limit" hint="0 = unlimited"><input type="number" min={0} className="input" value={edit.perCustomerLimit} onChange={(e) => setEdit({ ...edit, perCustomerLimit: e.target.value })} /></Field></div>
            <div className="flex gap-5 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} />Active</label><label className="flex items-center gap-2"><input type="checkbox" checked={edit.showOnSite} onChange={(e) => setEdit({ ...edit, showOnSite: e.target.checked })} />Show on Offers page</label></div>
            {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
            <button className="btn-primary">Save coupon</button>
          </form>
        </Modal>
      )}
      {node}
    </div>
  );
}
