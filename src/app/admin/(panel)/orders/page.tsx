"use client";
import { useCallback, useEffect, useState } from "react";
import { Download, Printer, Search } from "lucide-react";
import { api, dt, rangeQuery } from "@/lib/client/admin";
import { DateFilter, Field, Modal, PageHeader, Pager, Status, Table, inr, useToast } from "@/components/admin/ui";

const NEXT: Record<string, string[]> = { pending: ["confirmed"], confirmed: ["preparing"], preparing: ["ready"], ready: ["out_for_delivery", "delivered"], out_for_delivery: ["delivered"], delivered: [], cancelled: [] };
const L = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export default function Orders() {
  const [rows, setRows] = useState<any[]>([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [q, setQ] = useState(""); const [status, setStatus] = useState(""); const [payment, setPayment] = useState(""); const [type, setType] = useState("");
  const [dateOn, setDateOn] = useState(false);
  const [f, setF] = useState<{ range: string; from?: string; to?: string }>({ range: "30d" });
  const [sel, setSel] = useState<any | null>(null);
  const { toast, node } = useToast();

  const query = useCallback((page: number, extra = "") => {
    const p = new URLSearchParams({ page: String(page) });
    if (q) p.set("q", q); if (status) p.set("status", status); if (payment) p.set("payment", payment); if (type) p.set("type", type);
    return `${p}${dateOn && !(f.range === "custom" && !(f.from && f.to)) ? `&${rangeQuery(f)}` : ""}${extra}`;
  }, [q, status, payment, type, dateOn, f]);

  const load = useCallback(async (page = 1) => {
    const r = await api<any>(`/api/admin/orders?${query(page)}`);
    if (r.ok) { setRows(r.rows); setMeta({ page: r.page, pages: r.pages, total: r.total }); }
  }, [query]);

  useEffect(() => { const t = setTimeout(() => load(1), 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { const h = () => load(meta.page); window.addEventListener("rp-admin-new", h); return () => window.removeEventListener("rp-admin-new", h); }, [load, meta.page]);

  const update = async (id: string, body: any) => {
    const r = await api<any>(`/api/admin/orders/${id}`, { method: "PUT", body });
    toast(r.ok, r.ok ? "Order updated" : r.error || "Failed");
    if (r.ok) { await load(meta.page); setSel((s: any) => (s && s._id === id ? { ...s, ...r.order } : s)); }
    return r.ok;
  };

  return (
    <div>
      <PageHeader title="Orders" subtitle="Live – new orders appear automatically">
        <a className="btn-ghost" href={`/api/admin/orders?format=csv&${query(1)}`}><Download className="h-4 w-4" /> Export CSV</a>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 muted" /><input className="input w-64 pl-9" placeholder="Order #, name, phone…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" /></div>
        <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">All statuses</option>{Object.keys(NEXT).map((s) => <option key={s} value={s}>{L(s)}</option>)}</select>
        <select className="input w-auto" value={payment} onChange={(e) => setPayment(e.target.value)} aria-label="Payment method"><option value="">All payments</option><option value="cod">Cash on Delivery</option><option value="pay_at_restaurant">Pay at Restaurant</option><option value="razorpay">Razorpay</option></select>
        <select className="input w-auto" value={type} onChange={(e) => setType(e.target.value)} aria-label="Order type"><option value="">Delivery & takeaway</option><option value="delivery">Delivery</option><option value="takeaway">Takeaway</option></select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={dateOn} onChange={(e) => setDateOn(e.target.checked)} /> Date filter</label>
        {dateOn && <DateFilter value={f} onChange={setF} />}
      </div>

      <Table head={["Order", "Customer", "Type", "Total", "Payment", "Status", "Placed", ""]} empty="No orders match your filters.">
        {rows.map((o) => (
          <tr key={o._id} className="hover:bg-brand-50/50">
            <td className="px-4 py-3 font-semibold">{o.orderNumber}</td>
            <td className="px-4 py-3">{o.customerSnapshot?.name}<p className="muted text-xs">{o.customerSnapshot?.phone}</p></td>
            <td className="px-4 py-3 capitalize">{o.type}</td>
            <td className="px-4 py-3 font-semibold">{inr(o.total)}</td>
            <td className="px-4 py-3"><p className="text-xs">{L(o.paymentMethod)}</p><Status s={o.paymentStatus} /></td>
            <td className="px-4 py-3"><Status s={o.status} /></td>
            <td className="px-4 py-3 text-xs">{dt(o.createdAt)}</td>
            <td className="px-4 py-3"><button className="btn-ghost btn-sm" onClick={() => setSel(o)}>View</button></td>
          </tr>
        ))}
      </Table>
      <Pager {...meta} onPage={load} />

      {sel && <OrderModal o={sel} onClose={() => setSel(null)} onUpdate={update} />}
      {node}
    </div>
  );
}

function OrderModal({ o, onClose, onUpdate }: { o: any; onClose: () => void; onUpdate: (id: string, b: any) => Promise<boolean> }) {
  const [reason, setReason] = useState("");
  const [refund, setRefund] = useState("");
  const settled = o.paymentStatus === "paid" || o.paymentStatus === "partially_refunded";
  const canRefund = settled && o.total - (o.refundedAmount ?? 0) > 0;
  return (
    <Modal title={`Order ${o.orderNumber}`} onClose={onClose} wide>
      <div className="print-area space-y-4 text-sm">
        <div className="hidden print:block"><h1 className="text-xl font-bold">Order receipt</h1></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><p className="label">Customer</p><p className="font-semibold">{o.customerSnapshot?.name}</p><p>{o.customerSnapshot?.phone}</p><p>{o.customerSnapshot?.email}</p></div>
          <div><p className="label">{o.type === "delivery" ? "Delivery address" : "Takeaway"}</p>{o.type === "delivery" ? <p>{[o.address?.line1, o.address?.line2, o.address?.city, o.address?.pincode].filter(Boolean).join(", ")}{o.address?.landmark ? ` (${o.address.landmark})` : ""}</p> : <p>Pickup at restaurant</p>}</div>
        </div>
        <table className="w-full"><thead className="border-b text-left text-xs uppercase muted"><tr><th className="py-2">Item</th><th>Qty</th><th className="text-right">Amount</th></tr></thead>
          <tbody className="divide-y divide-[rgb(var(--line))]">{(o.items ?? []).map((i: any) => <tr key={i._id}><td className="py-2">{i.name}{i.portion ? ` (${i.portion})` : ""}<p className="muted text-xs">{[...(i.customizations ?? []).map((c: any) => `${c.name}: ${c.choice}`), ...(i.addons ?? []).map((a: any) => `+ ${a.name}`)].join(" · ")}</p></td><td>{i.quantity}</td><td className="text-right">{inr(i.lineTotal)}</td></tr>)}</tbody></table>
        {o.instructions && <p className="rounded-lg bg-amber-50 p-3 text-amber-900"><b>Instructions:</b> {o.instructions}</p>}
        <dl className="ml-auto max-w-xs space-y-1">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between"><dt>Discount {o.couponCode && `(${o.couponCode})`}</dt><dd>−{inr(o.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Taxes</dt><dd>{inr(o.taxAmount)}</dd></div>
          {o.deliveryCharge > 0 && <div className="flex justify-between"><dt>Delivery</dt><dd>{inr(o.deliveryCharge)}</dd></div>}
          <div className="flex justify-between border-t pt-1 text-base font-bold"><dt>Total</dt><dd>{inr(o.total)}</dd></div>
          {o.refundedAmount > 0 && <div className="flex justify-between text-orange-700"><dt>Refunded</dt><dd>−{inr(o.refundedAmount)}</dd></div>}
        </dl>
        <p className="muted text-xs">{dt(o.createdAt)} · {L(o.paymentMethod)} · <Status s={o.paymentStatus} /></p>
      </div>

      <div className="mt-5 space-y-4 border-t border-[rgb(var(--line))] pt-4">
        <div className="flex flex-wrap items-center gap-2"><span className="label mb-0">Status:</span><Status s={o.status} />
          {NEXT[o.status]?.filter((n) => !(o.type === "takeaway" && n === "out_for_delivery")).map((n) => <button key={n} className="btn-primary btn-sm" onClick={() => onUpdate(o._id, { status: n })}>Mark {L(n)}</button>)}
        </div>
        {!["delivered", "cancelled"].includes(o.status) && (
          <div className="flex flex-wrap items-end gap-2"><div className="min-w-48 flex-1"><Field label="Cancel reason"><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Optional" /></Field></div><button className="btn-danger btn-sm" onClick={() => confirm("Cancel this order?") && onUpdate(o._id, { status: "cancelled", cancelReason: reason || undefined })}>Cancel order</button></div>
        )}
        {o.paymentMethod !== "razorpay" && o.status !== "cancelled" && <button className="btn-ghost btn-sm" onClick={() => onUpdate(o._id, { paymentStatus: o.paymentStatus === "paid" ? "unpaid" : "paid" })}>Mark as {o.paymentStatus === "paid" ? "unpaid" : "paid"}</button>}
        {canRefund && (
          <div className="flex flex-wrap items-end gap-2"><div className="w-40"><Field label={`Refund (max ${inr(o.total - (o.refundedAmount ?? 0))})`}><input type="number" min={1} className="input" value={refund} onChange={(e) => setRefund(e.target.value)} /></Field></div>
            <button className="btn-ghost btn-sm" disabled={!Number(refund)} onClick={() => confirm(`Refund ${inr(Number(refund))}?${o.paymentMethod === "razorpay" ? " This will be sent to Razorpay." : ""}`) && onUpdate(o._id, { refundAmount: Number(refund) }).then((ok) => ok && setRefund(""))}>Issue refund</button></div>
        )}
        <button className="btn-ghost btn-sm" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print receipt</button>
      </div>
    </Modal>
  );
}
