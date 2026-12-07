"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { Minus, Plus, Tag, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart";
import { money } from "@/lib/utils";
import { pixel, track } from "@/lib/client/track";
import FoodImage from "./FoodImage";

type Quote = { totals: { subtotal: number; discount: number; taxAmount: number; deliveryCharge: number; total: number }; coupon: { code: string; discount: number } | null; minOrderMet: boolean; minOrder: number; taxLabel: string; taxInclusive: boolean };
type Props = { pay: { cod: boolean; payAtRestaurant: boolean; razorpay: boolean }; delivery: { enabled: boolean; takeawayEnabled: boolean; minOrder: number; freeAbove: number; charge: number }; symbol: string; currency: string };

declare global { interface Window { Razorpay?: any } }

export default function CheckoutClient({ pay, delivery, symbol, currency }: Props) {
  const router = useRouter();
  const { lines, setQty, remove, clear } = useCart();
  const [type, setType] = useState<"delivery" | "takeaway">(delivery.enabled ? "delivery" : "takeaway");
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState("");
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteErr, setQuoteErr] = useState("");
  const [cust, setCust] = useState({ name: "", phone: "", email: "" });
  const [addr, setAddr] = useState({ line1: "", line2: "", city: "", pincode: "", landmark: "" });
  const [saved, setSaved] = useState<any[]>([]);
  const [instructions, setInstructions] = useState("");
  const [method, setMethod] = useState<"cod" | "pay_at_restaurant" | "razorpay">("cod");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const startedRef = useRef(false);
  const paymentInfoRef = useRef<string | null>(null);

  const payload = useCallback((code?: string) => ({
    items: lines.map((l) => ({ itemId: l.itemId, quantity: l.quantity, portion: l.portion, addonIds: l.addonIds, customizations: l.customizations })),
    type, couponCode: code || undefined,
  }), [lines, type]);

  // Authoritative server-side quote
  useEffect(() => {
    if (!lines.length) { setQuote(null); return; }
    const t = setTimeout(async () => {
      const r = await fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload(applied)) }).then((r) => r.json()).catch(() => null);
      if (r?.ok) { setQuote(r); setQuoteErr(""); }
      else { setQuoteErr(r?.error || "Could not price your cart"); if (applied) { setApplied(""); setCouponMsg({ ok: false, t: r?.error }); } }
    }, 250);
    return () => clearTimeout(t);
  }, [lines, type, applied, payload]);

  // default payment method follows order type / availability
  useEffect(() => {
    const options = [type === "delivery" && pay.cod && "cod", type === "takeaway" && pay.payAtRestaurant && "pay_at_restaurant", pay.razorpay && "razorpay"].filter(Boolean) as typeof method[];
    if (!options.includes(method)) setMethod(options[0] ?? "cod");
  }, [type, pay, method]);

  // prefill from account
  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((r) => { if (r.customer) setCust((c) => ({ name: c.name || r.customer.name, phone: c.phone || r.customer.phone || "", email: c.email || r.customer.email || "" })); });
    fetch("/api/account/addresses").then((r) => r.json()).then((r) => r.ok && setSaved(r.addresses));
  }, []);

  // InitiateCheckout once per cart session
  useEffect(() => {
    if (lines.length && !startedRef.current) {
      startedRef.current = true;
      const total = lines.reduce((a, l) => a + l.unitPrice * l.quantity, 0);
      track("checkout_start", { value: total });
      pixel("InitiateCheckout", { value: total, currency, num_items: lines.reduce((a, l) => a + l.quantity, 0), content_ids: lines.map((l) => l.itemId), content_type: "product" });
    }
  }, [lines, currency]);

  const applyCoupon = async () => {
    if (!coupon.trim()) return;
    const r = await fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload(coupon)) }).then((r) => r.json()).catch(() => null);
    if (r?.ok && r.coupon) { setApplied(r.coupon.code); setCouponMsg({ ok: true, t: `${r.coupon.code} applied – you save ${money(r.coupon.discount, symbol)}` }); track("coupon_applied", { refId: r.coupon.code }); }
    else setCouponMsg({ ok: false, t: r?.error || "Invalid coupon" });
  };

  const selectMethod = (m: typeof method) => {
    setMethod(m);
    if (paymentInfoRef.current !== m) { paymentInfoRef.current = m; pixel("AddPaymentInfo", { value: quote?.totals.total, currency, content_type: "product" }); }
  };

  const placeOrder = async () => {
    setError("");
    if (!cust.name.trim() || !/^[+]?[0-9\s-]{8,15}$/.test(cust.phone)) return setError("Please enter your name and a valid phone number");
    if (type === "delivery" && addr.line1.trim().length < 3) return setError("Please enter your delivery address");
    setBusy(true);
    const r = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload(applied), customer: cust, address: type === "delivery" ? addr : undefined, paymentMethod: method, instructions: instructions || undefined, website }) }).then((r) => r.json()).catch(() => null);
    if (!r?.ok) { setBusy(false); return setError(r?.error || "Could not place order. Please try again."); }

    const done = () => { clear(); router.push(`/order/${r.orderNumber}?t=${r.trackingToken}`); };

    if (r.razorpay) {
      if (!window.Razorpay) { setBusy(false); return setError("Payment window failed to load. Please refresh and try again."); }
      const rz = new window.Razorpay({
        key: r.razorpay.keyId, amount: r.razorpay.amount, currency: r.razorpay.currency, order_id: r.razorpay.orderId, name: "Order " + r.orderNumber,
        prefill: { name: cust.name, contact: cust.phone, email: cust.email },
        handler: async (resp: any) => {
          const v = await fetch("/api/payments/razorpay/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: r.orderId, ...resp }) }).then((x) => x.json()).catch(() => null);
          if (v?.ok) done(); else { setBusy(false); setError("Payment could not be verified. If money was deducted it will be refunded automatically. Order: " + r.orderNumber); }
        },
        modal: { ondismiss: () => { setBusy(false); setError("Payment was cancelled. Your order is saved as unpaid – you can place it again."); } },
      });
      rz.on("payment.failed", () => { setBusy(false); setError("Payment failed. Please try again."); });
      rz.open();
      return;
    }
    done();
  };

  if (!lines.length) return <div className="py-20 text-center"><p className="muted">Your cart is empty.</p><Link href="/menu" className="btn-primary mt-5">Browse the menu</Link></div>;

  const t = quote?.totals;
  const methods = [
    type === "delivery" && pay.cod && ["cod", "Cash on Delivery"],
    type === "takeaway" && pay.payAtRestaurant && ["pay_at_restaurant", "Pay at Restaurant"],
    pay.razorpay && ["razorpay", "Pay online (UPI / Card / Netbanking)"],
  ].filter(Boolean) as [typeof method, string][];

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-5">
      {pay.razorpay && <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />}
      <div className="space-y-6 lg:col-span-3">
        <ul className="card divide-y divide-[rgb(var(--line))]">
          {lines.map((l) => (
            <li key={l.key} className="flex gap-4 p-4">
              <FoodImage src={l.imageUrl} alt={l.name} className="h-20 w-20 shrink-0 rounded-xl" sizes="80px" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{l.name}</p>
                <p className="muted text-xs">{[l.portion, ...l.customizations.map((c) => c.choice), ...l.addonNames].filter(Boolean).join(" · ")}</p>
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center rounded-full border border-[rgb(var(--line))]">
                    <button className="p-2" onClick={() => setQty(l.key, l.quantity - 1)} aria-label="Decrease"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-6 text-center text-sm font-semibold">{l.quantity}</span>
                    <button className="p-2" onClick={() => setQty(l.key, l.quantity + 1)} aria-label="Increase"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                  <span className="font-semibold">{money(l.unitPrice * l.quantity, symbol)}</span>
                </div>
              </div>
              <button onClick={() => remove(l.key)} aria-label={`Remove ${l.name}`} className="self-start p-1 text-red-600"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>

        <div className="card space-y-4 p-5">
          <h2 className="text-lg font-bold">Order type</h2>
          <div className="grid grid-cols-2 gap-3">
            {delivery.enabled && <button onClick={() => setType("delivery")} className={`rounded-xl border p-3 text-sm font-semibold ${type === "delivery" ? "border-brand-500 bg-brand-50 text-brand-600" : "border-[rgb(var(--line))]"}`}>🛵 Delivery</button>}
            {delivery.takeawayEnabled && <button onClick={() => setType("takeaway")} className={`rounded-xl border p-3 text-sm font-semibold ${type === "takeaway" ? "border-brand-500 bg-brand-50 text-brand-600" : "border-[rgb(var(--line))]"}`}>🥡 Takeaway</button>}
          </div>
          <h2 className="pt-2 text-lg font-bold">Your details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="o-name">Name *</label><input id="o-name" className="input" value={cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })} autoComplete="name" /></div>
            <div><label className="label" htmlFor="o-phone">Phone *</label><input id="o-phone" className="input" inputMode="tel" value={cust.phone} onChange={(e) => setCust({ ...cust, phone: e.target.value })} autoComplete="tel" /></div>
          </div>
          <div><label className="label" htmlFor="o-email">Email (for updates)</label><input id="o-email" type="email" className="input" value={cust.email} onChange={(e) => setCust({ ...cust, email: e.target.value })} autoComplete="email" /></div>

          {type === "delivery" && (
            <div className="space-y-3">
              {!!saved.length && <div><label className="label">Saved addresses</label><select className="input" onChange={(e) => { const a = saved.find((s) => s._id === e.target.value); if (a) setAddr({ line1: a.line1, line2: a.line2 || "", city: a.city || "", pincode: a.pincode || "", landmark: a.landmark || "" }); }}><option value="">Choose…</option>{saved.map((a) => <option key={a._id} value={a._id}>{a.label} – {a.line1}</option>)}</select></div>}
              <div><label className="label" htmlFor="a1">Delivery address *</label><input id="a1" className="input" placeholder="House / flat, street" value={addr.line1} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} autoComplete="address-line1" /></div>
              <div className="grid gap-3 sm:grid-cols-3">
                <input className="input" placeholder="Area / locality" value={addr.line2} onChange={(e) => setAddr({ ...addr, line2: e.target.value })} aria-label="Area" />
                <input className="input" placeholder="City" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} aria-label="City" />
                <input className="input" placeholder="Pincode" inputMode="numeric" value={addr.pincode} onChange={(e) => setAddr({ ...addr, pincode: e.target.value })} aria-label="Pincode" />
              </div>
              <input className="input" placeholder="Landmark (optional)" value={addr.landmark} onChange={(e) => setAddr({ ...addr, landmark: e.target.value })} aria-label="Landmark" />
            </div>
          )}
          <div><label className="label" htmlFor="o-ins">Special instructions</label><textarea id="o-ins" className="input min-h-20" maxLength={500} placeholder="Less spicy, no onions, ring the bell…" value={instructions} onChange={(e) => setInstructions(e.target.value)} /></div>
          <input tabIndex={-1} autoComplete="off" className="hidden" aria-hidden value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>
      </div>

      <aside className="lg:col-span-2">
        <div className="card sticky top-24 space-y-4 p-5">
          <h2 className="text-lg font-bold">Summary</h2>
          <div className="flex gap-2">
            <div className="relative flex-1"><Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 muted" /><input className="input pl-9 uppercase" placeholder="Coupon code" value={coupon} onChange={(e) => setCoupon(e.target.value)} onKeyDown={(e) => e.key === "Enter" && applyCoupon()} aria-label="Coupon code" /></div>
            <button className="btn-ghost" onClick={applyCoupon}>Apply</button>
          </div>
          {couponMsg && <p role="status" className={`text-sm ${couponMsg.ok ? "text-green-600" : "text-red-600"}`}>{couponMsg.t}</p>}
          {quoteErr && <p className="text-sm text-red-600" role="alert">{quoteErr}</p>}

          {t && (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="muted">Subtotal</dt><dd>{money(t.subtotal, symbol)}</dd></div>
              {t.discount > 0 && <div className="flex justify-between text-green-600"><dt>Discount ({quote?.coupon?.code})</dt><dd>−{money(t.discount, symbol)}</dd></div>}
              <div className="flex justify-between"><dt className="muted">{quote?.taxLabel}{quote?.taxInclusive ? " (included)" : ""}</dt><dd>{money(t.taxAmount, symbol)}</dd></div>
              {type === "delivery" && <div className="flex justify-between"><dt className="muted">Delivery</dt><dd>{t.deliveryCharge ? money(t.deliveryCharge, symbol) : "Free"}</dd></div>}
              <div className="flex justify-between border-t border-[rgb(var(--line))] pt-3 text-lg font-bold"><dt>Total</dt><dd>{money(t.total, symbol)}</dd></div>
            </dl>
          )}
          {quote && !quote.minOrderMet && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Minimum order for delivery is {money(quote.minOrder, symbol)}.</p>}

          <fieldset className="space-y-2"><legend className="label">Payment</legend>
            {methods.length === 0 && <p className="text-sm text-red-600">No payment method is available for this order type.</p>}
            {methods.map(([k, label]) => (
              <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${method === k ? "border-brand-500 bg-brand-50" : "border-[rgb(var(--line))]"}`}>
                <input type="radio" name="pm" checked={method === k} onChange={() => selectMethod(k)} className="accent-[rgb(var(--brand-500))]" />{label}
              </label>
            ))}
          </fieldset>
          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
          <button className="btn-primary w-full py-3 text-base" disabled={busy || !t || !methods.length || (quote ? !quote.minOrderMet : false)} onClick={placeOrder}>{busy ? "Processing…" : method === "razorpay" ? `Pay ${t ? money(t.total, symbol) : ""}` : "Place order"}</button>
          <p className="muted text-center text-xs">Prices are confirmed by our server. We never store card details.</p>
        </div>
      </aside>
    </div>
  );
}
