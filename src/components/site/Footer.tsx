import Link from "next/link";
import { Facebook, Instagram, Mail, MapPin, Phone, Youtube } from "lucide-react";
import WhatsAppButton from "./WhatsAppButton";

export default function Footer({ s, nav }: { s: any; nav: { label: string; href: string }[] }) {
  const wa = (s.whatsapp || "").replace(/\D/g, "");
  return (
    <footer className="mt-20 border-t border-[rgb(var(--line))] bg-[rgb(var(--surface))]">
      <div className="container-x grid gap-10 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <h3 className="h-display text-2xl font-bold">{s.name}</h3>
          <p className="muted mt-2 max-w-sm text-sm">{s.footerText || s.tagline}</p>
          <div className="mt-4 flex gap-3">
            {s.social?.instagram && <a href={s.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="rounded-full border border-[rgb(var(--line))] p-2 hover:bg-brand-50"><Instagram className="h-4 w-4" /></a>}
            {s.social?.facebook && <a href={s.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="rounded-full border border-[rgb(var(--line))] p-2 hover:bg-brand-50"><Facebook className="h-4 w-4" /></a>}
            {s.social?.youtube && <a href={s.social.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="rounded-full border border-[rgb(var(--line))] p-2 hover:bg-brand-50"><Youtube className="h-4 w-4" /></a>}
          </div>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Explore</h4>
          <ul className="space-y-2 text-sm">
            {nav.map((n) => <li key={n.href}><Link href={n.href} className="muted hover:text-brand-500">{n.label}</Link></li>)}
            <li><Link href="/track" className="muted hover:text-brand-500">Track Order</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Visit us</h4>
          <ul className="space-y-2 text-sm muted">
            {s.address && <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{s.address}</li>}
            {s.phone && <li className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0" /><a href={`tel:${s.phone}`}>{s.phone}</a></li>}
            {s.email && <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0" /><a href={`mailto:${s.email}`}>{s.email}</a></li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-[rgb(var(--line))] py-4 text-center text-xs muted">© {new Date().getFullYear()} {s.name}. All rights reserved.</div>
      {wa && <WhatsAppButton number={wa} name={s.name} />}
    </footer>
  );
}
