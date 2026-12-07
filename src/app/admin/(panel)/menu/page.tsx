"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Star, Trash2 } from "lucide-react";
import { api } from "@/lib/client/admin";
import { Field, Modal, PageHeader, Pager, Status, Table, inr, useToast } from "@/components/admin/ui";
import ImageUpload from "@/components/admin/ImageUpload";

type Tab = "items" | "categories" | "addons";

export default function MenuAdmin() {
  const [tab, setTab] = useState<Tab>("items");
  return (
    <div>
      <PageHeader title="Food Menu" subtitle="Dishes, categories and add-ons" />
      <div className="mb-5 flex gap-2">{([["items", "Dishes"], ["categories", "Categories"], ["addons", "Add-ons"]] as [Tab, string][]).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-full border px-4 py-1.5 text-sm ${tab === k ? "border-brand-500 bg-brand-500 text-white" : "border-[rgb(var(--line))]"}`}>{l}</button>)}</div>
      {tab === "items" && <Items />}{tab === "categories" && <Categories />}{tab === "addons" && <Addons />}
    </div>
  );
}

/* ---------------- Dishes ---------------- */
const blankItem = { name: "", description: "", category: "", imageUrl: "", imagePublicId: "", isVeg: true, basePrice: 0, portions: [] as { name: string; price: number }[], addons: [] as string[], customizations: [] as { name: string; options: string[] }[], available: true, featured: false, popular: false, isNewArrival: false, spiceLevel: 0, tags: [] as string[] };

function Items() {
  const [rows, setRows] = useState<any[]>([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [cats, setCats] = useState<any[]>([]); const [addons, setAddons] = useState<any[]>([]);
  const [q, setQ] = useState(""); const [cat, setCat] = useState("");
  const [edit, setEdit] = useState<any | null>(null);
  const { toast, node } = useToast();

  const load = useCallback(async (page = 1) => {
    const p = new URLSearchParams({ page: String(page), limit: "20" }); if (q) p.set("q", q); if (cat) p.set("f_category", cat);
    const r = await api<any>(`/api/admin/items?${p}`);
    if (r.ok) { setRows(r.rows); setMeta({ page: r.page, pages: r.pages, total: r.total }); }
  }, [q, cat]);
  useEffect(() => { const t = setTimeout(() => load(1), 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { api<any>("/api/admin/categories?limit=100").then((r) => r.ok && setCats(r.rows)); api<any>("/api/admin/addons?limit=100").then((r) => r.ok && setAddons(r.rows)); }, []);

  const quick = async (id: string, body: any) => { const r = await api<any>(`/api/admin/items/${id}`, { method: "PUT", body }); toast(r.ok, r.ok ? "Updated" : r.error); load(meta.page); };
  const del = async (id: string) => { if (!confirm("Delete this dish permanently?")) return; const r = await api<any>(`/api/admin/items/${id}`, { method: "DELETE" }); toast(r.ok, r.ok ? "Deleted" : r.error); load(meta.page); };

  return (<>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap gap-2"><input className="input w-56" placeholder="Search dishes" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select className="input w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"><option value="">All categories</option>{cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></div>
      <button className="btn-primary" onClick={() => setEdit({ ...blankItem, category: cats[0]?._id ?? "" })}><Plus className="h-4 w-4" /> Add dish</button>
    </div>
    <Table head={["Dish", "Category", "Price", "Available", "Featured", ""]} empty="No dishes yet.">
      {rows.map((i) => (
        <tr key={i._id}>
          <td className="px-4 py-3"><div className="flex items-center gap-3">{i.imageUrl ? <img src={i.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover" /> : <div className="h-10 w-10 rounded-lg bg-brand-50" />}<div><p className="font-semibold"><span className={`mr-1.5 inline-block h-2.5 w-2.5 rounded-full ${i.isVeg ? "bg-green-600" : "bg-red-600"}`} />{i.name}</p><p className="muted text-xs">{[i.popular && "Popular", i.isNewArrival && "New"].filter(Boolean).join(" · ")}</p></div></div></td>
          <td className="px-4 py-3">{i.category?.name}</td>
          <td className="px-4 py-3">{inr(i.basePrice)}{!!i.portions?.length && <span className="muted text-xs"> +{i.portions.length} sizes</span>}</td>
          <td className="px-4 py-3"><input type="checkbox" checked={i.available} onChange={(e) => quick(i._id, { available: e.target.checked })} aria-label="Available" /></td>
          <td className="px-4 py-3"><button onClick={() => quick(i._id, { featured: !i.featured })} aria-label="Toggle featured"><Star className={`h-4 w-4 ${i.featured ? "fill-amber-400 text-amber-400" : "muted"}`} /></button></td>
          <td className="px-4 py-3"><div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => setEdit({ ...blankItem, ...i, category: i.category?._id ?? i.category, addons: (i.addons ?? []).map((a: any) => a._id ?? a) })}>Edit</button><button className="text-red-600" onClick={() => del(i._id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button></div></td>
        </tr>
      ))}
    </Table>
    <Pager {...meta} onPage={load} />
    {edit && <ItemForm init={edit} cats={cats} addons={addons} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(meta.page); toast(true, "Dish saved"); }} />}
    {node}
  </>);
}

function ItemForm({ init, cats, addons, onClose, onSaved }: { init: any; cats: any[]; addons: any[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState(init);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setF((p: any) => ({ ...p, [k]: v }));
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setBusy(true);
    const body = { ...f, basePrice: Number(f.basePrice), portions: f.portions.filter((p: any) => p.name).map((p: any) => ({ name: p.name, price: Number(p.price) })), customizations: f.customizations.filter((c: any) => c.name && c.options.length), tags: f.tags };
    const r = await api<any>(f._id ? `/api/admin/items/${f._id}` : "/api/admin/items", { method: f._id ? "PUT" : "POST", body });
    setBusy(false); r.ok ? onSaved() : setErr(r.error || "Failed to save");
  };
  return (
    <Modal title={f._id ? "Edit dish" : "Add dish"} onClose={onClose} wide>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name *"><input className="input" required value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Category *"><select className="input" required value={f.category} onChange={(e) => set("category", e.target.value)}><option value="" disabled>Select…</option>{cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></Field>
        </div>
        <Field label="Description"><textarea className="input" rows={2} value={f.description} onChange={(e) => set("description", e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Base price (₹) *"><input type="number" min={0} step="0.01" required className="input" value={f.basePrice} onChange={(e) => set("basePrice", e.target.value)} /></Field>
          <Field label="Diet"><select className="input" value={f.isVeg ? "v" : "n"} onChange={(e) => set("isVeg", e.target.value === "v")}><option value="v">Vegetarian</option><option value="n">Non-vegetarian</option></select></Field>
          <Field label="Spice level"><select className="input" value={f.spiceLevel} onChange={(e) => set("spiceLevel", Number(e.target.value))}>{[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}</select></Field>
        </div>
        <ImageUpload value={f.imageUrl} tag="dish" onChange={(u, id) => setF((p: any) => ({ ...p, imageUrl: u, imagePublicId: id ?? "" }))} label="Photo" />

        <div><span className="label">Portion sizes / price variations (absolute price per size)</span>
          {f.portions.map((p: any, i: number) => <div key={i} className="mb-2 flex gap-2"><input className="input" placeholder="Half / Full / Large" value={p.name} onChange={(e) => set("portions", f.portions.map((x: any, j: number) => (j === i ? { ...x, name: e.target.value } : x)))} /><input type="number" min={0} className="input w-32" placeholder="Price" value={p.price} onChange={(e) => set("portions", f.portions.map((x: any, j: number) => (j === i ? { ...x, price: e.target.value } : x)))} /><button type="button" onClick={() => set("portions", f.portions.filter((_: any, j: number) => j !== i))} aria-label="Remove size"><Trash2 className="h-4 w-4 text-red-600" /></button></div>)}
          <button type="button" className="btn-ghost btn-sm" onClick={() => set("portions", [...f.portions, { name: "", price: f.basePrice }])}>+ Add size</button></div>

        <div><span className="label">Customisation groups (e.g. Spice: Mild, Medium, Hot)</span>
          {f.customizations.map((c: any, i: number) => <div key={i} className="mb-2 flex gap-2"><input className="input w-40" placeholder="Group" value={c.name} onChange={(e) => set("customizations", f.customizations.map((x: any, j: number) => (j === i ? { ...x, name: e.target.value } : x)))} /><input className="input" placeholder="Options, comma separated" value={c.options.join(", ")} onChange={(e) => set("customizations", f.customizations.map((x: any, j: number) => (j === i ? { ...x, options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } : x)))} /><button type="button" onClick={() => set("customizations", f.customizations.filter((_: any, j: number) => j !== i))} aria-label="Remove group"><Trash2 className="h-4 w-4 text-red-600" /></button></div>)}
          <button type="button" className="btn-ghost btn-sm" onClick={() => set("customizations", [...f.customizations, { name: "", options: [] }])}>+ Add group</button></div>

        {!!addons.length && <div><span className="label">Available add-ons</span><div className="flex flex-wrap gap-2">{addons.map((a) => <label key={a._id} className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${f.addons.includes(a._id) ? "border-brand-500 bg-brand-50" : "border-[rgb(var(--line))]"}`}><input type="checkbox" hidden checked={f.addons.includes(a._id)} onChange={(e) => set("addons", e.target.checked ? [...f.addons, a._id] : f.addons.filter((x: string) => x !== a._id))} />{a.name} (+₹{a.price})</label>)}</div></div>}
        <Field label="Search tags (comma separated)"><input className="input" value={f.tags.join(", ")} onChange={(e) => set("tags", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} /></Field>
        <div className="flex flex-wrap gap-5 text-sm">{([["available", "Available"], ["featured", "Featured"], ["popular", "Popular"], ["isNewArrival", "New arrival"]] as const).map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={!!f[k]} onChange={(e) => set(k, e.target.checked)} />{l}</label>)}</div>
        {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
        <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save dish"}</button>
      </form>
    </Modal>
  );
}

/* ---------------- Categories ---------------- */
function Categories() {
  const [rows, setRows] = useState<any[]>([]); const [edit, setEdit] = useState<any | null>(null); const { toast, node } = useToast();
  const load = useCallback(() => api<any>("/api/admin/categories?limit=100").then((r) => r.ok && setRows(r.rows)), []);
  useEffect(() => { load(); }, [load]);
  const save = async (e: React.FormEvent) => { e.preventDefault(); const r = await api<any>(edit._id ? `/api/admin/categories/${edit._id}` : "/api/admin/categories", { method: edit._id ? "PUT" : "POST", body: { ...edit, sortOrder: Number(edit.sortOrder) || 0 } }); toast(r.ok, r.ok ? "Saved" : r.error); if (r.ok) { setEdit(null); load(); } };
  const del = async (id: string) => { if (!confirm("Delete category?")) return; const r = await api<any>(`/api/admin/categories/${id}`, { method: "DELETE" }); toast(r.ok, r.ok ? "Deleted" : r.error); load(); };
  return (<>
    <div className="mb-4 text-right"><button className="btn-primary" onClick={() => setEdit({ name: "", description: "", imageUrl: "", sortOrder: rows.length, active: true })}><Plus className="h-4 w-4" /> Add category</button></div>
    <Table head={["Category", "Order", "Status", ""]} empty="No categories yet.">
      {rows.map((c) => <tr key={c._id}><td className="px-4 py-3 font-semibold">{c.name}</td><td className="px-4 py-3">{c.sortOrder}</td><td className="px-4 py-3"><Status s={c.active ? "active" : "inactive"} /></td><td className="px-4 py-3"><div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => setEdit(c)}>Edit</button><button className="text-red-600" onClick={() => del(c._id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button></div></td></tr>)}
    </Table>
    {edit && <Modal title={edit._id ? "Edit category" : "Add category"} onClose={() => setEdit(null)}><form onSubmit={save} className="space-y-3">
      <Field label="Name *"><input className="input" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
      <Field label="Description"><input className="input" value={edit.description ?? ""} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
      <ImageUpload value={edit.imageUrl} tag="category" onChange={(u) => setEdit({ ...edit, imageUrl: u })} />
      <Field label="Sort order"><input type="number" className="input" value={edit.sortOrder} onChange={(e) => setEdit({ ...edit, sortOrder: e.target.value })} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> Visible on website</label>
      <button className="btn-primary">Save</button></form></Modal>}
    {node}
  </>);
}

/* ---------------- Add-ons ---------------- */
function Addons() {
  const [rows, setRows] = useState<any[]>([]); const [f, setF] = useState({ name: "", price: "", isVeg: true }); const { toast, node } = useToast();
  const load = useCallback(() => api<any>("/api/admin/addons?limit=100").then((r) => r.ok && setRows(r.rows)), []);
  useEffect(() => { load(); }, [load]);
  const add = async (e: React.FormEvent) => { e.preventDefault(); const r = await api<any>("/api/admin/addons", { method: "POST", body: { ...f, price: Number(f.price) } }); toast(r.ok, r.ok ? "Add-on created" : r.error); if (r.ok) { setF({ name: "", price: "", isVeg: true }); load(); } };
  const patch = async (id: string, body: any) => { const r = await api<any>(`/api/admin/addons/${id}`, { method: "PUT", body }); toast(r.ok, r.ok ? "Saved" : r.error); load(); };
  const del = async (id: string) => { if (!confirm("Delete add-on?")) return; await api(`/api/admin/addons/${id}`, { method: "DELETE" }); load(); };
  return (<>
    <form onSubmit={add} className="card mb-4 flex flex-wrap items-end gap-3 p-4"><Field label="Name"><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Extra cheese" /></Field><Field label="Price (₹)"><input type="number" min={0} required className="input w-28" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></Field><button className="btn-primary">Add</button></form>
    <Table head={["Add-on", "Price", "Available", ""]} empty="No add-ons yet.">
      {rows.map((a) => <tr key={a._id}><td className="px-4 py-3 font-semibold">{a.name}</td><td className="px-4 py-3"><input type="number" min={0} className="input w-24 py-1.5" defaultValue={a.price} onBlur={(e) => Number(e.target.value) !== a.price && patch(a._id, { price: Number(e.target.value) })} aria-label="Price" /></td><td className="px-4 py-3"><input type="checkbox" checked={a.available} onChange={(e) => patch(a._id, { available: e.target.checked })} aria-label="Available" /></td><td className="px-4 py-3"><button className="text-red-600" onClick={() => del(a._id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button></td></tr>)}
    </Table>{node}
  </>);
}
