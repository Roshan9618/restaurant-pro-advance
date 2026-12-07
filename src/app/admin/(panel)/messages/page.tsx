"use client";
import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { api, dt } from "@/lib/client/admin";
import { PageHeader, Pager, useToast } from "@/components/admin/ui";

export default function Messages() {
  const [rows, setRows] = useState<any[]>([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [q, setQ] = useState(""); const { toast, node } = useToast();
  const load = useCallback(async (page = 1) => {
    const r = await api<any>(`/api/admin/messages?page=${page}&q=${encodeURIComponent(q)}`);
    if (r.ok) { setRows(r.rows); setMeta({ page: r.page, pages: r.pages, total: r.total }); }
  }, [q]);
  useEffect(() => { const t = setTimeout(() => load(1), 250); return () => clearTimeout(t); }, [load]);
  const read = async (id: string, v: boolean) => { await api(`/api/admin/messages/${id}`, { method: "PUT", body: { read: v } }); load(meta.page); };
  const del = async (id: string) => { if (!confirm("Delete message?")) return; const r = await api<any>(`/api/admin/messages/${id}`, { method: "DELETE" }); toast(r.ok, r.ok ? "Deleted" : r.error); load(meta.page); };
  return (
    <div>
      <PageHeader title="Contact messages"><input className="input w-56" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" /></PageHeader>
      <div className="space-y-3">
        {!rows.length && <p className="muted card p-8 text-center text-sm">No messages.</p>}
        {rows.map((m) => (
          <article key={m._id} className={`card p-4 ${m.read ? "" : "border-l-4 border-l-brand-500"}`}>
            <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">{m.subject || "(no subject)"}</p><p className="muted text-xs">{m.name} · {[m.email && <a key="e" className="underline" href={`mailto:${m.email}`}>{m.email}</a>, m.phone && <a key="p" className="underline" href={`tel:${m.phone}`}>{m.phone}</a>].filter(Boolean).reduce<any[]>((a, x, i) => (i ? [...a, " · ", x] : [x]), [])} · {dt(m.createdAt)}</p></div>
              <div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => read(m._id, !m.read)}>{m.read ? "Mark unread" : "Mark read"}</button><button className="text-red-600" onClick={() => del(m._id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button></div></div>
            <p className="mt-2 whitespace-pre-line text-sm">{m.message}</p>
          </article>
        ))}
      </div>
      <Pager {...meta} onPage={load} />{node}
    </div>
  );
}
