"use client";
import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { api, dt } from "@/lib/client/admin";
import { Modal, PageHeader, Pager, Status, Table, inr, useToast } from "@/components/admin/ui";

export default function Customers() {
  const [rows, setRows] = useState<any[]>([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [q, setQ] = useState(""); const [reg, setReg] = useState(""); const [sort, setSort] = useState("newest");
  const [sel, setSel] = useState<any | null>(null);
  const { toast, node } = useToast();
  const qs = (page: number) => `page=${page}&q=${encodeURIComponent(q)}&sort=${sort}${reg ? `&registered=${reg}` : ""}`;
  const load = useCallback(async (page = 1) => {
    const r = await api<any>(`/api/admin/customers?${qs(page)}`);
    if (r.ok) { setRows(r.rows); setMeta({ page: r.page, pages: r.pages, total: r.total }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, reg, sort]);
  useEffect(() => { const t = setTimeout(() => load(1), 250); return () => clearTimeout(t); }, [load]);

  const open = async (id: string) => { const r = await api<any>(`/api/admin/customers/${id}`); r.ok ? setSel(r) : toast(false, r.error || "Failed"); };
  const block = async (id: string, blocked: boolean) => { const r = await api<any>(`/api/admin/customers/${id}`, { method: "PUT", body: { blocked } }); toast(r.ok, r.ok ? (blocked ? "Customer blocked" : "Customer unblocked") : r.error); if (r.ok) open(id); };

  return (
    <div>
      <PageHeader title="Customers" subtitle="Personal data – visible to managers and owners only"><a className="btn-ghost" href={`/api/admin/customers?format=csv&${qs(1)}`}><Download className="h-4 w-4" /> Export CSV</a></PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="input w-60" placeholder="Search name, email, phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select className="input w-auto" value={reg} onChange={(e) => setReg(e.target.value)} aria-label="Account type"><option value="">All customers</option><option value="true">Registered</option><option value="false">Guest checkouts</option></select>
        <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort"><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
      </div>
      <Table head={["Customer", "Contact", "Orders", "Total spent", "Joined", ""]} empty="No customers found.">
        {rows.map((c) => (
          <tr key={c._id}><td className="px-4 py-3 font-semibold">{c.name} {c.registered ? "" : <span className="badge bg-stone-200 text-stone-700">Guest</span>} {c.blocked && <span className="badge bg-red-100 text-red-700">Blocked</span>}</td>
            <td className="px-4 py-3 text-xs">{c.email}<p>{c.phone}</p></td><td className="px-4 py-3">{c.totalOrders}</td><td className="px-4 py-3">{inr(c.totalSpent)}</td><td className="px-4 py-3 text-xs">{dt(c.createdAt)}</td>
            <td className="px-4 py-3"><button className="btn-ghost btn-sm" onClick={() => open(c._id)}>Profile</button></td></tr>
        ))}
      </Table>
      <Pager {...meta} onPage={load} />
      {sel && (
        <Modal title={sel.customer.name} onClose={() => setSel(null)} wide>
          <div className="grid gap-4 text-sm sm:grid-cols-3"><div><p className="label">Email</p>{sel.customer.email || "—"}</div><div><p className="label">Phone</p>{sel.customer.phone || "—"}</div><div><p className="label">Registered</p>{dt(sel.customer.createdAt)}</div>
            <div><p className="label">Total orders</p><b>{sel.totalOrders}</b></div><div><p className="label">Total spending</p><b>{inr(sel.totalSpent)}</b></div><div><p className="label">Account</p>{sel.customer.registered ? "Registered" : "Guest"}</div></div>
          {!!sel.addresses.length && <div className="mt-4"><p className="label">Saved addresses</p><ul className="text-sm">{sel.addresses.map((a: any) => <li key={a._id}>{a.label}: {[a.line1, a.line2, a.city, a.pincode].filter(Boolean).join(", ")}</li>)}</ul></div>}
          <h3 className="mt-5 font-bold">Order history</h3>
          <div className="mt-2 max-h-60 overflow-y-auto rounded-xl border border-[rgb(var(--line))]"><table className="w-full text-sm"><tbody className="divide-y divide-[rgb(var(--line))]">{sel.orders.map((o: any) => <tr key={o._id}><td className="px-3 py-2 font-medium">{o.orderNumber}</td><td className="px-3 py-2 text-xs">{dt(o.createdAt)}</td><td className="px-3 py-2">{inr(o.total)}</td><td className="px-3 py-2"><Status s={o.status} /></td></tr>)}{!sel.orders.length && <tr><td className="muted p-4 text-center">No orders</td></tr>}</tbody></table></div>
          {!!sel.reservations.length && <><h3 className="mt-5 font-bold">Reservations</h3><ul className="mt-2 text-sm">{sel.reservations.map((r: any) => <li key={r._id}>{r.date} {r.time} · {r.guests} guests · <Status s={r.status} /></li>)}</ul></>}
          <div className="mt-5"><button className={sel.customer.blocked ? "btn-ghost btn-sm" : "btn-danger btn-sm"} onClick={() => block(sel.customer._id, !sel.customer.blocked)}>{sel.customer.blocked ? "Unblock customer" : "Block customer"}</button></div>
        </Modal>
      )}
      {node}
    </div>
  );
}
