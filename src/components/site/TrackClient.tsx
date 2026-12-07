"use client";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChefHat, Circle, PackageCheck, Bike, ClipboardCheck, Clock, XCircle } from "lucide-react";
import { money, STATUS_LABEL } from "@/lib/utils";
import { once, pixel } from "@/lib/client/track";

const FLOW = ["pending", "confirmed", "preparing", "ready", "out_for_delivery", "delivered"] as const;
const ICON: Record<string, any> = { pending: Clock, confirmed: ClipboardCheck, preparing: ChefHat, ready: PackageCheck, out_for_delivery: Bike, delivered: CheckCircle2 };

export default function TrackClient({ number, token, phone }: { number: string; token?: string; phone?: string }) {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const fired = useRef(false);

  const load = async () => {
    const p = new URLSearchParams({ number });
    if (token) p.set("t", token); if (phone) p.set("phone", phone);
    const r = await fetch(`/api/orders/track?${p}`, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    if (!r) return setErr("Network error");
    if (!r.ok) return setErr(r.error);
    setErr(""); setData(r);
    // Server atomically grants the Purchase event exactly once; localStorage guard is an extra browser-side safety net.
    if (r.firePurchase && !fired.current && once(`purchase_${r.pixelEventId}`)) {
      fired.current = true;
      pixel("Purchase", { value: r.order.total, currency: r.currency, content_type: "product", num_items: r.items.reduce((a: number, i: any) => a + i.quantity, 0) }, r.pixelEventId);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 15000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [number, token, phone]);

  if (err) return <div className="card p-6 text-center text-red-600" role="alert">{err}</div>;
  if (!data) return <div className="card h-48 animate-pulse" />;
  const o = data.order;
  const cancelled = o.status === "cancelled";
  const flow: string[] = o.type === "takeaway" ? FLOW.filter((s) => s !== "out_for_delivery") : [...FLOW];
  const idx = flow.indexOf(o.status);
  const symbol = "₹";

  return (
    <div className="space-y-6">
      <div className="card p-6 text-center">
        {token && !cancelled && <p className="mb-2 text-green-600"><CheckCircle2 className="mx-auto h-10 w-10" /></p>}
        <h1 className="h-display text-3xl font-bold">{token && o.status === "pending" ? "Thank you! Order received" : `Order ${o.orderNumber}`}</h1>
        {token && <p className="muted mt-1">Order number <b className="text-[rgb(var(--ink))]">{o.orderNumber}</b> – save it to track your order.</p>}
        <p className="mt-3"><span className={`badge ${cancelled ? "bg-red-100 text-red-700" : o.status === "delivered" ? "bg-green-100 text-green-700" : "bg-brand-50 text-brand-600"}`}>{STATUS_LABEL[o.status]}</span></p>
      </div>

      {cancelled ? (
        <div className="card flex items-start gap-3 p-5 text-red-700"><XCircle className="h-6 w-6 shrink-0" /><div><p className="font-semibold">This order was cancelled.</p>{o.cancelReason && <p className="text-sm">{o.cancelReason}</p>}</div></div>
      ) : (
        <ol className="card p-6">
          {flow.map((s, i) => {
            const done = i <= idx, Icon = done ? ICON[s] : Circle;
            const at = o.statusHistory?.find((h: any) => h.status === s)?.at;
            return (
              <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
                {i < flow.length - 1 && <span className={`absolute left-[15px] top-8 h-full w-0.5 ${i < idx ? "bg-brand-500" : "bg-[rgb(var(--line))]"}`} />}
                <span className={`z-10 flex h-8 w-8 items-center justify-center rounded-full ${done ? "bg-brand-500 text-white" : "border border-[rgb(var(--line))] bg-[rgb(var(--surface))] muted"}`}><Icon className="h-4 w-4" /></span>
                <div><p className={`font-medium ${i === idx ? "text-brand-600" : done ? "" : "muted"}`}>{STATUS_LABEL[s]}</p>{at && <p className="muted text-xs">{new Date(at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>}</div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="card p-6">
        <h2 className="font-bold">Order details</h2>
        <ul className="mt-3 divide-y divide-[rgb(var(--line))] text-sm">
          {data.items.map((i: any, k: number) => <li key={k} className="flex justify-between py-2"><span>{i.quantity} × {i.name}{i.portion ? ` (${i.portion})` : ""}{i.addons?.length ? <span className="muted"> + {i.addons.map((a: any) => a.name).join(", ")}</span> : null}</span><span>{money(i.lineTotal, symbol)}</span></li>)}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-[rgb(var(--line))] pt-3 text-sm">
          <div className="flex justify-between"><dt className="muted">Subtotal</dt><dd>{money(o.subtotal, symbol)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between text-green-600"><dt>Discount {o.couponCode && `(${o.couponCode})`}</dt><dd>−{money(o.discount, symbol)}</dd></div>}
          <div className="flex justify-between"><dt className="muted">Taxes</dt><dd>{money(o.taxAmount, symbol)}</dd></div>
          {o.type === "delivery" && <div className="flex justify-between"><dt className="muted">Delivery</dt><dd>{money(o.deliveryCharge, symbol)}</dd></div>}
          <div className="flex justify-between pt-1 text-base font-bold"><dt>Total</dt><dd>{money(o.total, symbol)}</dd></div>
        </dl>
        <p className="muted mt-3 text-xs">{o.type === "delivery" ? "Delivery" : "Takeaway"} · {o.paymentMethod === "cod" ? "Cash on Delivery" : o.paymentMethod === "pay_at_restaurant" ? "Pay at Restaurant" : "Online payment"} · Payment {o.paymentStatus}</p>
      </div>
    </div>
  );
}
