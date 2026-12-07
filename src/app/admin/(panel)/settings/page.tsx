"use client";
import { Field, PageHeader } from "@/components/admin/ui";
import ImageUpload from "@/components/admin/ImageUpload";
import { useSettings } from "@/components/admin/useSettings";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const KEYS = ["name", "tagline", "logoUrl", "faviconUrl", "address", "mapEmbedUrl", "phone", "whatsapp", "email", "openingHours", "delivery", "tax", "currency", "currencySymbol", "theme", "seo", "social", "payments", "demoMode"];

const Card = ({ title, children, cols = 2 }: { title: string; children: React.ReactNode; cols?: 1 | 2 | 3 }) => (
  <section className="card p-5"><h2 className="mb-4 font-bold">{title}</h2><div className={`grid gap-4 ${cols === 3 ? "sm:grid-cols-3" : cols === 2 ? "sm:grid-cols-2" : ""}`}>{children}</div></section>
);

export default function SettingsPage() {
  const { s, set, save, busy, rzp, node } = useSettings(KEYS);
  if (!s) return <div className="card h-60 animate-pulse" />;
  const hours = DAYS.map((d) => s.openingHours?.find((h: any) => h.day === d) ?? { day: d, open: "11:00", close: "23:00", closed: false });
  const setHour = (i: number, k: string, v: any) => set("openingHours", hours.map((h: any, j: number) => (j === i ? { ...h, [k]: v } : h)));
  const num = (path: string) => (e: React.ChangeEvent<HTMLInputElement>) => set(path, Number(e.target.value));

  return (
    <form onSubmit={save} className="max-w-4xl space-y-6">
      <PageHeader title="Website Settings" subtitle="Owner access required to save."><button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save all settings"}</button></PageHeader>

      <Card title="Restaurant">
        <Field label="Restaurant name"><input className="input" value={s.name ?? ""} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Tagline"><input className="input" value={s.tagline ?? ""} onChange={(e) => set("tagline", e.target.value)} /></Field>
        <ImageUpload label="Logo" value={s.logoUrl} tag="logo" onChange={(u) => set("logoUrl", u)} />
        <ImageUpload label="Favicon" value={s.faviconUrl} tag="favicon" onChange={(u) => set("faviconUrl", u)} />
      </Card>

      <Card title="Contact">
        <div className="sm:col-span-2"><Field label="Address"><input className="input" value={s.address ?? ""} onChange={(e) => set("address", e.target.value)} /></Field></div>
        <Field label="Phone"><input className="input" value={s.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></Field>
        <Field label="WhatsApp (with country code)" hint="e.g. 919876543210"><input className="input" value={s.whatsapp ?? ""} onChange={(e) => set("whatsapp", e.target.value)} /></Field>
        <Field label="Email"><input type="email" className="input" value={s.email ?? ""} onChange={(e) => set("email", e.target.value)} /></Field>
        <Field label="Google Maps embed URL" hint="Maps → Share → Embed a map → copy the src URL only"><input className="input" value={s.mapEmbedUrl ?? ""} onChange={(e) => set("mapEmbedUrl", e.target.value)} placeholder="https://www.google.com/maps/embed?pb=…" /></Field>
      </Card>

      <section className="card p-5"><h2 className="mb-4 font-bold">Opening hours</h2>
        <div className="space-y-2">{hours.map((h: any, i: number) => (
          <div key={h.day} className="flex flex-wrap items-center gap-3 text-sm"><span className="w-24 font-medium">{h.day}</span>
            <input type="time" className="input w-32 py-1.5" disabled={h.closed} value={h.open} onChange={(e) => setHour(i, "open", e.target.value)} aria-label={`${h.day} opens`} /> to
            <input type="time" className="input w-32 py-1.5" disabled={h.closed} value={h.close} onChange={(e) => setHour(i, "close", e.target.value)} aria-label={`${h.day} closes`} />
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={h.closed} onChange={(e) => setHour(i, "closed", e.target.checked)} /> Closed</label></div>))}</div></section>

      <Card title="Delivery & takeaway" cols={3}>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!s.delivery?.enabled} onChange={(e) => set("delivery.enabled", e.target.checked)} /> Delivery enabled</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!s.delivery?.takeawayEnabled} onChange={(e) => set("delivery.takeawayEnabled", e.target.checked)} /> Takeaway enabled</label>
        <span />
        <Field label="Delivery charge (₹)"><input type="number" min={0} className="input" value={s.delivery?.charge ?? 0} onChange={num("delivery.charge")} /></Field>
        <Field label="Free delivery above (₹)" hint="0 = never free"><input type="number" min={0} className="input" value={s.delivery?.freeAbove ?? 0} onChange={num("delivery.freeAbove")} /></Field>
        <Field label="Minimum delivery order (₹)"><input type="number" min={0} className="input" value={s.delivery?.minOrder ?? 0} onChange={num("delivery.minOrder")} /></Field>
      </Card>

      <Card title="Taxes & currency" cols={3}>
        <Field label="Tax label"><input className="input" value={s.tax?.label ?? ""} onChange={(e) => set("tax.label", e.target.value)} /></Field>
        <Field label="Tax rate (%)"><input type="number" min={0} max={100} step="0.01" className="input" value={s.tax?.percent ?? 0} onChange={num("tax.percent")} /></Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={!!s.tax?.inclusive} onChange={(e) => set("tax.inclusive", e.target.checked)} /> Prices already include tax</label>
        <Field label="Currency code" hint="Razorpay supports INR for most accounts"><input className="input uppercase" maxLength={3} value={s.currency ?? ""} onChange={(e) => set("currency", e.target.value.toUpperCase())} /></Field>
        <Field label="Currency symbol"><input className="input" maxLength={3} value={s.currencySymbol ?? ""} onChange={(e) => set("currencySymbol", e.target.value)} /></Field>
      </Card>

      <Card title="Theme & fonts" cols={3}>
        <Field label="Primary colour"><div className="flex gap-2"><input type="color" className="h-10 w-14 rounded border border-[rgb(var(--line))]" value={s.theme?.primary ?? "#c2410c"} onChange={(e) => set("theme.primary", e.target.value)} /><input className="input font-mono" value={s.theme?.primary ?? ""} onChange={(e) => set("theme.primary", e.target.value)} /></div></Field>
        <Field label="Heading font"><select className="input" value={s.theme?.fontDisplay ?? "Playfair Display"} onChange={(e) => set("theme.fontDisplay", e.target.value)}><option>Playfair Display</option><option>Lora</option></select></Field>
        <Field label="Body font"><select className="input" value={s.theme?.fontSans ?? "Inter"} onChange={(e) => set("theme.fontSans", e.target.value)}><option>Inter</option><option>Poppins</option></select></Field>
      </Card>

      <Card title="Payments" cols={1}>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!s.payments?.codEnabled} onChange={(e) => set("payments.codEnabled", e.target.checked)} /> Cash on Delivery (delivery orders)</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!s.payments?.payAtRestaurantEnabled} onChange={(e) => set("payments.payAtRestaurantEnabled", e.target.checked)} /> Pay at Restaurant (takeaway orders)</label>
        <div><label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={!rzp} checked={!!s.payments?.razorpayEnabled && rzp} onChange={(e) => set("payments.razorpayEnabled", e.target.checked)} /> Razorpay online payments</label>
          <p className="muted mt-1 text-xs">{rzp ? "Razorpay keys detected on the server. Payments are only marked successful after server-side signature verification." : "Not available: add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment variables and redeploy."}</p></div>
        <Field label="Meta Pixel “Purchase” rule for non-online payments" hint="Online payments always require a verified signature.">
          <select className="input max-w-md" value={s.payments?.purchaseEventRule ?? "verified_payment_or_confirmed"} onChange={(e) => set("payments.purchaseEventRule", e.target.value)}><option value="verified_payment_or_confirmed">After the restaurant confirms the order (recommended)</option><option value="order_placed">As soon as the order is placed</option></select></Field>
      </Card>

      <Card title="SEO">
        <div className="sm:col-span-2"><Field label="Page title"><input className="input" value={s.seo?.title ?? ""} onChange={(e) => set("seo.title", e.target.value)} /></Field></div>
        <div className="sm:col-span-2"><Field label="Meta description"><textarea className="input" rows={2} value={s.seo?.description ?? ""} onChange={(e) => set("seo.description", e.target.value)} /></Field></div>
        <Field label="Keywords"><input className="input" value={s.seo?.keywords ?? ""} onChange={(e) => set("seo.keywords", e.target.value)} /></Field>
        <ImageUpload label="Social share image" value={s.seo?.ogImage} tag="seo" onChange={(u) => set("seo.ogImage", u)} />
      </Card>

      <Card title="Social media" cols={3}>
        {(["instagram", "facebook", "youtube"] as const).map((k) => <Field key={k} label={k[0].toUpperCase() + k.slice(1) + " URL"}><input className="input" value={s.social?.[k] ?? ""} onChange={(e) => set(`social.${k}`, e.target.value)} placeholder="https://" /></Field>)}
      </Card>

      <section className="card border-amber-300 p-5"><h2 className="font-bold">Demo mode</h2>
        <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={!!s.demoMode} onChange={(e) => set("demoMode", e.target.checked)} /> Show demo data only</label>
        <p className="muted mt-2 text-xs">When ON, the site and admin show only records flagged as demo. When OFF, demo records are excluded from the website, orders, revenue, analytics and reports, so sample numbers never mix with real business revenue. Turn this off before going live.</p></section>

      <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save all settings"}</button>
      {node}
    </form>
  );
}
