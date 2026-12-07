import Link from "next/link";
import Image from "next/image";
import { Clock, MapPin, Tag } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { getHomeData } from "@/lib/data";
import { MenuCard } from "@/components/site/MenuCard";
import FoodImage from "@/components/site/FoodImage";
import { Stars } from "@/components/site/Reviews";
import Reveal from "@/components/site/Reveal";

export default async function Home() {
  const [s, d] = await Promise.all([getSettings(), getHomeData()]);
  const sections: string[] = s.homepageSections?.length ? s.homepageSections : ["hero", "categories", "featured", "offers", "popular", "story", "reviews", "hours"];
  const sym = s.currencySymbol;

  const blocks: Record<string, React.ReactNode> = {
    hero: (
      <section key="hero" className="relative isolate -mt-16 flex min-h-[88vh] items-center overflow-hidden bg-stone-900 text-white">
        {s.heroImageUrl ? <Image src={s.heroImageUrl} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-50" /> : <div className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-700 via-stone-900 to-black" />}
        <div className="container-x pt-24">
          <Reveal>
            {s.logoUrl && <Image src={s.logoUrl} alt={`${s.name} logo`} width={72} height={72} className="mb-5 h-18 w-18 rounded-full border-2 border-white/30 object-cover" />}
            <p className="mb-3 text-sm uppercase tracking-[.25em] text-white/70">{s.welcomeMessage}</p>
            <h1 className="h-display max-w-3xl text-5xl font-bold leading-tight sm:text-7xl">{s.heroTitle}</h1>
            <p className="mt-5 max-w-xl text-lg text-white/80">{s.heroSubtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/menu" className="btn-primary px-7 py-3 text-base">Order Now</Link>
              <Link href="/reservations" className="btn border border-white/40 px-7 py-3 text-base text-white hover:bg-white/10">Book a Table</Link>
            </div>
          </Reveal>
        </div>
      </section>
    ),
    categories: d.categories.length > 0 && (
      <section key="cat" className="container-x mt-16">
        <h2 className="h-display text-3xl font-bold">Explore Our Menu</h2>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {d.categories.map((c: any) => (
            <Link key={c._id} href={`/menu?category=${c.slug}`} className="group card overflow-hidden text-center transition hover:-translate-y-1 hover:shadow-md">
              <FoodImage src={c.imageUrl} alt={c.name} className="aspect-square w-full" sizes="200px" />
              <p className="p-3 text-sm font-semibold">{c.name}</p>
            </Link>
          ))}
        </div>
      </section>
    ),
    featured: d.featured.length > 0 && (
      <section key="feat" className="container-x mt-16">
        <div className="flex items-end justify-between"><h2 className="h-display text-3xl font-bold">Chef's Featured</h2><Link href="/menu" className="text-sm font-semibold text-brand-500">View full menu →</Link></div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{d.featured.map((i: any) => <MenuCard key={i._id} item={i} symbol={sym} />)}</div>
      </section>
    ),
    offers: d.offers.length > 0 && (
      <section key="off" className="mt-16 bg-brand-50 py-12">
        <div className="container-x">
          <div className="flex items-end justify-between"><h2 className="h-display text-3xl font-bold">Special Offers</h2><Link href="/offers" className="text-sm font-semibold text-brand-500">All offers →</Link></div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {d.offers.map((o: any) => (
              <div key={o._id} className="card border-dashed p-5">
                <Tag className="h-5 w-5 text-brand-500" />
                <p className="mt-2 text-2xl font-bold">{o.type === "percent" ? `${o.value}% OFF` : `${sym}${o.value} OFF`}</p>
                <p className="muted mt-1 text-sm">{o.description}</p>
                <p className="mt-3 inline-block rounded-lg bg-brand-500 px-3 py-1 font-mono text-sm font-bold tracking-wider text-white">{o.code}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    ),
    popular: d.popular.length > 0 && (
      <section key="pop" className="container-x mt-16">
        <h2 className="h-display text-3xl font-bold">Most Loved Dishes</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{d.popular.map((i: any) => <MenuCard key={i._id} item={i} symbol={sym} />)}</div>
      </section>
    ),
    story: s.story && (
      <section key="story" className="container-x mt-20 grid items-center gap-10 md:grid-cols-2">
        <FoodImage src={s.heroImageUrl} alt="Our restaurant" className="aspect-[4/3] w-full rounded-3xl" />
        <Reveal>
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-500">Our story</p>
          <h2 className="h-display mt-2 text-3xl font-bold">{s.tagline}</h2>
          <p className="muted mt-4 whitespace-pre-line leading-relaxed">{s.story}</p>
          <Link href="/about" className="btn-ghost mt-6">Read more</Link>
        </Reveal>
      </section>
    ),
    reviews: d.reviews.length > 0 && (
      <section key="rev" className="container-x mt-20">
        <h2 className="h-display text-3xl font-bold">What Guests Say</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {d.reviews.slice(0, 6).map((r: any) => (
            <figure key={r._id} className="card p-5"><Stars n={r.rating} /><blockquote className="mt-3 text-sm leading-relaxed">“{r.comment}”</blockquote><figcaption className="muted mt-3 text-sm font-semibold">— {r.name}</figcaption></figure>
          ))}
        </div>
        <Link href="/contact#reviews" className="btn-ghost mt-6">Write a review</Link>
      </section>
    ),
    hours: (
      <section key="hours" className="container-x mt-20 grid gap-6 md:grid-cols-2">
        <div className="card p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold"><Clock className="h-5 w-5 text-brand-500" /> Opening Hours</h2>
          <ul className="mt-4 divide-y divide-[rgb(var(--line))] text-sm">
            {(s.openingHours ?? []).map((h: any) => <li key={h.day} className="flex justify-between py-2"><span className="font-medium">{h.day}</span><span className="muted">{h.closed ? "Closed" : `${h.open} – ${h.close}`}</span></li>)}
          </ul>
        </div>
        <div className="card overflow-hidden">
          <div className="p-6"><h2 className="flex items-center gap-2 text-xl font-bold"><MapPin className="h-5 w-5 text-brand-500" /> Find Us</h2><p className="muted mt-2 text-sm">{s.address}</p></div>
          {s.mapEmbedUrl ? <iframe title="Map" src={s.mapEmbedUrl} loading="lazy" className="h-64 w-full border-0" referrerPolicy="no-referrer-when-downgrade" /> : s.address ? <a className="btn-ghost m-6 mt-0" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`}>Open in Google Maps</a> : null}
        </div>
      </section>
    ),
  };

  return (
    <>
      {sections.map((k) => blocks[k] || null)}
      <section className="container-x mt-20">
        <div className="rounded-3xl bg-brand-500 p-10 text-center text-white">
          <h2 className="h-display text-3xl font-bold">Hungry? Your table is waiting.</h2>
          <div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/menu" className="btn bg-white text-brand-600 hover:bg-brand-50">Order Now</Link><Link href="/reservations" className="btn border border-white/60 text-white hover:bg-white/10">Book a Table</Link></div>
        </div>
      </section>
    </>
  );
}
