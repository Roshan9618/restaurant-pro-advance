"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Trash2, Upload } from "lucide-react";
import { api, uploadImage } from "@/lib/client/admin";
import { PageHeader, Pager, bytes, useToast } from "@/components/admin/ui";

const CATS = [["food", "Food"], ["interior", "Interior"], ["exterior", "Exterior"], ["events", "Events"], ["special", "Special occasions"]];

export default function GalleryAdmin() {
  const [rows, setRows] = useState<any[]>([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [cat, setCat] = useState("food"); const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const { toast, node } = useToast();

  const load = useCallback(async (page = 1) => {
    const r = await api<any>(`/api/admin/media?page=${page}${filter === "all" ? "" : `&tag=${filter ? `gallery:${filter}` : ""}`}`);
    if (r.ok) { setRows(r.rows); setMeta({ page: r.page, pages: r.pages, total: r.total }); }
  }, [filter]);
  useEffect(() => { load(1); }, [load]);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return; setBusy(true);
    let ok = 0, last = "";
    for (const f of Array.from(files)) { try { await uploadImage(f, `gallery:${cat}`); ok++; } catch (e: any) { last = e.message; } }
    setBusy(false); if (ref.current) ref.current.value = "";
    toast(ok > 0, ok ? `${ok} photo(s) uploaded` : last || "Upload failed"); load(1);
  };
  const del = async (id: string) => { if (!confirm("Delete from Cloudinary and the library?")) return; const r = await api<any>(`/api/admin/media?id=${id}`, { method: "DELETE" }); toast(r.ok, r.ok ? "Deleted" : r.error); load(meta.page); };

  return (
    <div>
      <PageHeader title="Gallery & Media Library" subtitle="Files are stored permanently on Cloudinary">
        <select className="input w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Upload category">{CATS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
        <button className="btn-primary" disabled={busy} onClick={() => ref.current?.click()}><Upload className="h-4 w-4" /> {busy ? "Uploading…" : "Upload photos"}</button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">{[["", "Gallery (all)"], ...CATS, ["all", "Entire library"]].map(([k, l]) => <button key={k} onClick={() => setFilter(k)} className={`rounded-full border px-4 py-1.5 text-sm ${filter === k ? "border-brand-500 bg-brand-500 text-white" : "border-[rgb(var(--line))]"}`}>{l}</button>)}</div>
      {!rows.length && <p className="muted card p-10 text-center text-sm">Nothing here yet. Upload photos above.</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {rows.map((m) => (
          <figure key={m._id} className="card group relative overflow-hidden">
            {m.resourceType === "image" ? <img src={m.url} alt="" loading="lazy" className="aspect-square w-full object-cover" /> : <div className="muted flex aspect-square items-center justify-center text-xs">{m.resourceType}</div>}
            <figcaption className="muted p-2 text-[11px]">{m.tag?.replace("gallery:", "") || "—"} · {bytes(m.bytes)}</figcaption>
            <button onClick={() => del(m._id)} aria-label="Delete" className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1.5 text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100"><Trash2 className="h-3.5 w-3.5" /></button>
          </figure>))}
      </div>
      <Pager {...meta} onPage={load} />{node}
    </div>
  );
}
