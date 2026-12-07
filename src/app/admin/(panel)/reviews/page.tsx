"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { api, dt } from "@/lib/client/admin";
import { PageHeader, Pager, Status, useToast } from "@/components/admin/ui";
import { Stars } from "@/components/site/Reviews";

export default function ReviewsAdmin() {
  const [rows, setRows] = useState<any[]>([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [filter, setFilter] = useState("false");
  const { toast, node } = useToast();
  const load = useCallback(async (page = 1) => {
    const r = await api<any>(`/api/admin/reviews?page=${page}${filter ? `&f_approved=${filter}` : ""}`);
    if (r.ok) { setRows(r.rows); setMeta({ page: r.page, pages: r.pages, total: r.total }); }
  }, [filter]);
  useEffect(() => { load(1); }, [load]);
  const set = async (id: string, approved: boolean) => { const r = await api<any>(`/api/admin/reviews/${id}`, { method: "PUT", body: { approved } }); toast(r.ok, r.ok ? (approved ? "Review published" : "Review hidden") : r.error); load(meta.page); };
  const del = async (id: string) => { if (!confirm("Delete review?")) return; await api(`/api/admin/reviews/${id}`, { method: "DELETE" }); load(meta.page); };
  return (
    <div>
      <PageHeader title="Reviews" subtitle="Only approved reviews are shown on the website"><select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter"><option value="false">Awaiting approval</option><option value="true">Approved</option><option value="">All</option></select></PageHeader>
      <div className="space-y-3">
        {!rows.length && <p className="muted card p-8 text-center text-sm">No reviews here.</p>}
        {rows.map((r) => (
          <div key={r._id} className="card flex flex-wrap items-start justify-between gap-3 p-4">
            <div><div className="flex items-center gap-3"><span className="font-semibold">{r.name}</span><Stars n={r.rating} /><Status s={r.approved ? "approved" : "pending"} /></div><p className="mt-1 text-sm">{r.comment}</p><p className="muted mt-1 text-xs">{dt(r.createdAt)}</p></div>
            <div className="flex gap-2">{!r.approved ? <button className="btn-primary btn-sm" onClick={() => set(r._id, true)}><Check className="h-3.5 w-3.5" /> Approve</button> : <button className="btn-ghost btn-sm" onClick={() => set(r._id, false)}>Unpublish</button>}<button className="text-red-600" onClick={() => del(r._id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button></div>
          </div>
        ))}
      </div>
      <Pager {...meta} onPage={load} />{node}
    </div>
  );
}
