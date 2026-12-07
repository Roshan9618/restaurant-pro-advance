"use client";
import Link from "next/link";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Field, PageHeader } from "@/components/admin/ui";
import ImageUpload from "@/components/admin/ImageUpload";
import { useSettings } from "@/components/admin/useSettings";

const KEYS = ["heroImageUrl", "storyImageUrl", "heroTitle", "heroSubtitle", "welcomeMessage", "homepageSections", "story", "history", "mission", "vision", "qualityInfo", "chefs", "footerText", "navigation"];
const SECTIONS: Record<string, string> = { hero: "Hero banner", categories: "Food categories", featured: "Featured dishes", offers: "Special offers", popular: "Popular dishes", story: "Restaurant story", reviews: "Customer reviews", hours: "Opening hours & location" };
const DEFAULT_NAV = [{ label: "Home", href: "/" }, { label: "Menu", href: "/menu" }, { label: "Offers", href: "/offers" }, { label: "Reserve", href: "/reservations" }, { label: "Gallery", href: "/gallery" }, { label: "About", href: "/about" }, { label: "Contact", href: "/contact" }];

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="card space-y-4 p-5"><h2 className="font-bold">{title}</h2>{children}</section>;

export default function CMS() {
  const { s, set, save, busy, node } = useSettings(KEYS);
  if (!s) return <div className="card h-60 animate-pulse" />;
  const active: string[] = s.homepageSections?.length ? s.homepageSections : Object.keys(SECTIONS);
  const inactive = Object.keys(SECTIONS).filter((k) => !active.includes(k));
  const move = (i: number, d: number) => { const a = [...active]; [a[i], a[i + d]] = [a[i + d], a[i]]; set("homepageSections", a); };
  const nav: { label: string; href: string }[] = s.navigation?.length ? s.navigation : DEFAULT_NAV;
  const chefs: any[] = s.chefs ?? [];

  return (
    <form onSubmit={save} className="max-w-4xl space-y-6">
      <PageHeader title="Website CMS" subtitle="Edit what visitors see. Menu, offers, testimonials and gallery have their own screens."><button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save content"}</button></PageHeader>
      <div className="flex flex-wrap gap-2 text-sm">{[["/admin/menu", "Food menu"], ["/admin/coupons", "Offers"], ["/admin/reviews", "Testimonials"], ["/admin/gallery", "Gallery"], ["/admin/settings", "Restaurant info, contact & social"]].map(([h, l]) => <Link key={h} href={h} className="btn-ghost btn-sm">{l} →</Link>)}</div>

      <Card title="Homepage hero">
        <ImageUpload label="Hero background image" value={s.heroImageUrl} tag="hero" onChange={(u) => set("heroImageUrl", u)} />
        <Field label="Welcome line"><input className="input" value={s.welcomeMessage ?? ""} onChange={(e) => set("welcomeMessage", e.target.value)} /></Field>
        <Field label="Headline"><input className="input" value={s.heroTitle ?? ""} onChange={(e) => set("heroTitle", e.target.value)} /></Field>
        <Field label="Sub-headline"><textarea className="input" rows={2} value={s.heroSubtitle ?? ""} onChange={(e) => set("heroSubtitle", e.target.value)} /></Field>
      </Card>

      <Card title="Homepage layout (order & visibility)">
        <ul className="space-y-2">{active.map((k, i) => <li key={k} className="flex items-center justify-between rounded-xl border border-[rgb(var(--line))] px-3 py-2 text-sm"><span>{SECTIONS[k] ?? k}</span><span className="flex gap-1">
          <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up" className="p-1 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
          <button type="button" disabled={i === active.length - 1} onClick={() => move(i, 1)} aria-label="Move down" className="p-1 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
          <button type="button" onClick={() => set("homepageSections", active.filter((x) => x !== k))} className="px-2 text-xs text-red-600">Hide</button></span></li>)}</ul>
        {!!inactive.length && <div className="flex flex-wrap gap-2 text-sm"><span className="muted">Hidden:</span>{inactive.map((k) => <button type="button" key={k} className="btn-ghost btn-sm" onClick={() => set("homepageSections", [...active, k])}>+ {SECTIONS[k]}</button>)}</div>}
      </Card>

      <Card title="About us">
        <ImageUpload label="Story / about photo" value={s.storyImageUrl} tag="story" onChange={(u) => set("storyImageUrl", u)} />
        <Field label="Restaurant story"><textarea className="input" rows={4} value={s.story ?? ""} onChange={(e) => set("story", e.target.value)} /></Field>
        <Field label="Restaurant history"><textarea className="input" rows={3} value={s.history ?? ""} onChange={(e) => set("history", e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Mission"><textarea className="input" rows={3} value={s.mission ?? ""} onChange={(e) => set("mission", e.target.value)} /></Field><Field label="Vision"><textarea className="input" rows={3} value={s.vision ?? ""} onChange={(e) => set("vision", e.target.value)} /></Field></div>
        <Field label="Food quality information"><textarea className="input" rows={3} value={s.qualityInfo ?? ""} onChange={(e) => set("qualityInfo", e.target.value)} /></Field>
      </Card>

      <Card title="Chef profiles">
        {chefs.map((c, i) => (
          <div key={i} className="grid gap-3 rounded-xl border border-[rgb(var(--line))] p-3 sm:grid-cols-[auto_1fr]">
            <ImageUpload label="Photo" value={c.photoUrl} tag="chef" onChange={(u) => set("chefs", chefs.map((x, j) => (j === i ? { ...x, photoUrl: u } : x)))} />
            <div className="space-y-2"><div className="grid grid-cols-2 gap-2"><input className="input" placeholder="Name" value={c.name ?? ""} onChange={(e) => set("chefs", chefs.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} aria-label="Chef name" /><input className="input" placeholder="Role" value={c.role ?? ""} onChange={(e) => set("chefs", chefs.map((x, j) => (j === i ? { ...x, role: e.target.value } : x)))} aria-label="Chef role" /></div>
              <textarea className="input" rows={2} placeholder="Short bio" value={c.bio ?? ""} onChange={(e) => set("chefs", chefs.map((x, j) => (j === i ? { ...x, bio: e.target.value } : x)))} aria-label="Chef bio" />
              <button type="button" className="inline-flex items-center gap-1 text-xs text-red-600" onClick={() => set("chefs", chefs.filter((_, j) => j !== i))}><Trash2 className="h-3 w-3" /> Remove chef</button></div>
          </div>))}
        <button type="button" className="btn-ghost btn-sm" onClick={() => set("chefs", [...chefs, { name: "", role: "", bio: "", photoUrl: "" }])}><Plus className="h-3.5 w-3.5" /> Add chef</button>
      </Card>

      <Card title="Navigation">
        {nav.map((n, i) => <div key={i} className="flex gap-2"><input className="input" placeholder="Label" value={n.label} onChange={(e) => set("navigation", nav.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} aria-label="Label" /><input className="input" placeholder="/path" value={n.href} onChange={(e) => set("navigation", nav.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)))} aria-label="Link" /><button type="button" onClick={() => set("navigation", nav.filter((_, j) => j !== i))} aria-label="Remove link"><Trash2 className="h-4 w-4 text-red-600" /></button></div>)}
        <div className="flex gap-2"><button type="button" className="btn-ghost btn-sm" onClick={() => set("navigation", [...nav, { label: "", href: "/" }])}>+ Add link</button><button type="button" className="btn-ghost btn-sm" onClick={() => set("navigation", DEFAULT_NAV)}>Reset to default</button></div>
      </Card>

      <Card title="Footer"><Field label="Footer text"><textarea className="input" rows={2} value={s.footerText ?? ""} onChange={(e) => set("footerText", e.target.value)} /></Field></Card>
      <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save content"}</button>
      {node}
    </form>
  );
}
