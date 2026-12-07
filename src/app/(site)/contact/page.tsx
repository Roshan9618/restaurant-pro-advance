import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { getHomeData } from "@/lib/data";
import ContactForm from "@/components/site/ContactForm";
import { ReviewForm, Stars } from "@/components/site/Reviews";
import WhatsAppButton from "@/components/site/WhatsAppButton";

export const metadata: Metadata = { title: "Contact & Reviews" };

export default async function Contact() {
  const [s, d] = await Promise.all([getSettings(), getHomeData()]);
  const wa = (s.whatsapp || "").replace(/\D/g, "");
  const avg = d.reviews.length ? d.reviews.reduce((a: number, r: any) => a + r.rating, 0) / d.reviews.length : 0;
  return (
    <div className="container-x py-12">
      <h1 className="h-display text-4xl font-bold">Contact Us</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="space-y-5">
          <ul className="card divide-y divide-[rgb(var(--line))] text-sm">
            {s.address && <li className="flex gap-3 p-4"><MapPin className="h-5 w-5 shrink-0 text-brand-500" />{s.address}</li>}
            {s.phone && <li className="flex gap-3 p-4"><Phone className="h-5 w-5 shrink-0 text-brand-500" /><a href={`tel:${s.phone}`}>{s.phone}</a></li>}
            {s.email && <li className="flex gap-3 p-4"><Mail className="h-5 w-5 shrink-0 text-brand-500" /><a href={`mailto:${s.email}`}>{s.email}</a></li>}
          </ul>
          {wa && <WhatsAppButton number={wa} name={s.name} inline />}
          {s.mapEmbedUrl ? <iframe title="Map" src={s.mapEmbedUrl} loading="lazy" className="h-72 w-full rounded-2xl border-0" referrerPolicy="no-referrer-when-downgrade" /> : s.address ? <a className="btn-ghost" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`}>Open in Google Maps</a> : null}
        </div>
        <ContactForm />
      </div>

      <section id="reviews" className="mt-16 scroll-mt-24">
        <div className="flex flex-wrap items-center gap-3"><h2 className="h-display text-3xl font-bold">Customer Reviews</h2>{d.reviews.length > 0 && <span className="flex items-center gap-2 text-sm"><Stars n={avg} /> {avg.toFixed(1)} ({d.reviews.length})</span>}</div>
        <div className="mt-6 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {!d.reviews.length && <p className="muted">No reviews yet. Be the first!</p>}
            {d.reviews.map((r: any) => <div key={r._id} className="card p-5"><div className="flex items-center justify-between"><span className="font-semibold">{r.name}</span><Stars n={r.rating} /></div><p className="muted mt-2 text-sm">{r.comment}</p></div>)}
          </div>
          <ReviewForm />
        </div>
      </section>
    </div>
  );
}
