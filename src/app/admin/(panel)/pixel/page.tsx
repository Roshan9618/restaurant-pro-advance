"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, CircleSlash } from "lucide-react";
import { api, dt } from "@/lib/client/admin";
import { Field, PageHeader, useToast } from "@/components/admin/ui";

const EVENTS = [["PageView", "Every page / route change"], ["ViewContent", "Dish opened"], ["Search", "Menu search"], ["AddToCart", "Item added to cart"], ["InitiateCheckout", "Checkout opened"], ["AddPaymentInfo", "Payment method chosen"], ["Purchase", "Verified payment / confirmed order – once per order"], ["Contact", "WhatsApp click / contact form"], ["Lead", "Contact form / reservation"]];

export default function PixelAdmin() {
  const [p, setP] = useState<any>(null);
  const [capiToken, setCapiToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [browserTest, setBrowserTest] = useState("");
  const { toast, node } = useToast();

  const load = () => api<any>("/api/admin/pixel").then((r) => { if (r.ok) { setP(r.pixel); setCapiToken(r.capiTokenConfigured); } });
  useEffect(() => { load(); }, []);
  if (!p) return <div className="card h-60 animate-pulse" />;

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const r = await api<any>("/api/admin/pixel", { method: "PUT", body: { pixelId: p.pixelId, enabled: p.enabled, requireConsent: p.requireConsent, capiEnabled: !!p.capiEnabled, testEventCode: p.testEventCode || undefined } });
    setBusy(false); toast(r.ok, r.ok ? "Pixel settings saved" : r.error); if (r.ok) setP(r.pixel);
  };
  const test = async () => { setBusy(true); const r = await api<any>("/api/admin/pixel", { method: "POST" }); setBusy(false); toast(r.ok, r.ok ? "Test finished – see result below" : r.error); if (r.ok) setP(r.pixel); };
  const testBrowser = () => {
    const w = window.open("/?pixel_test=1", "_blank");
    setBrowserTest(w ? "Opened your site in a new tab. Open Meta Events Manager → Test events (or the Meta Pixel Helper extension) and confirm a PageView arrives. Note: the pixel only loads once the visitor accepts consent." : "Popup blocked – open your homepage manually.");
  };

  const status = !p.pixelId ? ["No Pixel ID saved", CircleSlash, "text-stone-500"] : p.enabled ? ["Enabled – loads on the public site", CheckCircle2, "text-green-600"] : ["Saved but disabled", CircleAlert, "text-amber-600"];
  const S = status[1] as any;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Meta Pixel" subtitle="Browser tracking with consent controls and duplicate protection" />
      <div className="card flex items-center gap-3 p-4"><S className={`h-6 w-6 ${status[2]}`} /><div><p className="font-semibold">Integration status</p><p className={`text-sm ${status[2]}`}>{status[0] as string}</p></div></div>

      <form onSubmit={save} className="card space-y-4 p-5">
        <Field label="Meta Pixel ID" hint="Numeric ID from Meta Events Manager (8–20 digits)."><input className="input font-mono" inputMode="numeric" value={p.pixelId} onChange={(e) => setP({ ...p, pixelId: e.target.value.trim() })} placeholder="123456789012345" /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.enabled} onChange={(e) => setP({ ...p, enabled: e.target.checked })} /> Enable Pixel on the website</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.requireConsent} onChange={(e) => setP({ ...p, requireConsent: e.target.checked })} /> Require visitor consent (cookie banner) before loading – recommended for GDPR / DPDP</label>
        <details className="rounded-xl border border-[rgb(var(--line))] p-3"><summary className="cursor-pointer text-sm font-medium">Conversions API (optional, server-side)</summary>
          <div className="mt-3 space-y-3 text-sm">
            <p className="muted">Access token is read from the <code>META_CAPI_ACCESS_TOKEN</code> server environment variable and is never sent to the browser. Status: {capiToken ? <b className="text-green-600">token configured</b> : <b className="text-amber-600">token missing</b>}.</p>
            <label className="flex items-center gap-2"><input type="checkbox" checked={!!p.capiEnabled} onChange={(e) => setP({ ...p, capiEnabled: e.target.checked })} /> Send Purchase events via Conversions API (de-duplicated with the browser event)</label>
            <Field label="Test event code (from Events Manager → Test events)"><input className="input font-mono" value={p.testEventCode ?? ""} onChange={(e) => setP({ ...p, testEventCode: e.target.value })} placeholder="TEST12345" /></Field>
          </div></details>
        <div className="flex flex-wrap gap-2"><button className="btn-primary" disabled={busy}>Save</button><button type="button" className="btn-ghost" disabled={busy} onClick={test}>Test integration</button><button type="button" className="btn-ghost" onClick={testBrowser}>Test in browser</button></div>
      </form>

      {(p.lastTestAt || browserTest) && <div className="card space-y-2 p-4 text-sm">{p.lastTestAt && <><p className="font-semibold">Last server test · {dt(p.lastTestAt)}</p><p className={p.lastTestResult?.startsWith("FAILED") ? "text-red-600" : ""}>{p.lastTestResult}</p></>}{browserTest && <p className="muted">{browserTest}</p>}</div>}

      <div className="card p-5"><h2 className="font-bold">Events tracked</h2>
        <ul className="mt-3 divide-y divide-[rgb(var(--line))] text-sm">{EVENTS.map(([e, d]) => <li key={e} className="flex justify-between gap-3 py-2"><code className="font-semibold">{e}</code><span className="muted text-right">{d}</span></li>)}</ul>
        <p className="muted mt-3 text-xs">Commerce events carry value and currency. Purchase fires only after a Razorpay-verified payment, or – for Cash on Delivery / Pay at Restaurant – according to your “Purchase event rule” in Settings → Payments. The server grants the event once per order, so refreshing the confirmation page never duplicates it.</p></div>
      {node}
    </div>
  );
}
