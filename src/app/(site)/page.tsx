import Link from "next/link";
import Image from "next/image";
import { Clock, MapPin, Quote, Tag, Scissors } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { getHomeData } from "@/lib/data";
import { MenuCard } from "@/components/site/MenuCard";
import FoodImage from "@/components/site/FoodImage";
import { Stars } from "@/components/site/Reviews";
import Reveal from "@/components/site/Reveal";
import Hero from "@/components/site/Hero";
import Marquee from "@/components/site/Marquee";
import SectionHeading from "@/components/site/SectionHeading";

export default async function Home() {
  const [s, d] = await Promise.all([getSettings(), getHomeData()]);
  const sections: string[] = s.homepageSections?.length ? s.homepageSections : ["hero", "categories", "featured", "offers", "popular", "story", "reviews", "hours"];
  const sym = s.currencySymbol;

  const stats: { value: string; label: string }[] = [];
  if (d.rating) stats.push({ value: `${d.rating.avg} ★`, label: `${d.rating.count} guest reviews` });
  if (d.dishCount) stats.push({ value: `${d.dishCount}+`, label: "Dishes on the menu" });
  stats.push({ value: "Fresh", label: "Cooked to order" });
  if (s.delivery?.enabled && s.delivery?.freeAbove) stats.push({ value: "Free delivery", label: `Above ${sym}${s.delivery.freeAbove}` });
  else stats.push({ value: "Easy", label: "Order & track online" });

  const tickerNames: string[] = [...d.featured, ...d.popular].map((i: any) => i.name).filter((n: string, i: number, a: string[]) => a.indexOf(n) === i);

  const blocks: Record<string, React.ReactNode> = {
    hero: (
      <div key="hero">
        <Hero name={s.name} logoUrl={s.logoUrl} welcome={s.welcomeMessage} title={s.heroTitle || s.name} subtitle={s.heroSubtitle} image={s.heroImageUrl} stats={stats.slice(0, 4)} />
        <Marquee items={tickerNames} />
      </div>
    ),
    categories: d.categories.length > 0 && (
      <section key="cat" className="container-x mt-20">
        <SectionHeading eyebrow="What are you craving?" title="Explore Our Menu" href="/menu" linkLabel="Full menu" />
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {d.categories.map((c: any, i: number) => (
            <Reveal key={c._id} delay={i * 0.06}>
              <Link href={`/menu?category=${c.slug}`} className="group relative block aspect-[3/4] overflow-hidden rounded-2xl">
                <FoodImage src={c.imageUrl} alt={c.name} className="absolute inset-0 h-full w-full" sizes="(max-width:768px) 50vw, 200px" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent transition group-hover:from-brand-700/85" />
                <p className="absolute inset-x-0 bottom-0 p-4 text-center text-base font-semibold text-white drop-shadow">{c.name}<span className="mt-1 block h-0.5 w-0 bg-white/80 mx-auto transition-all duration-300 group-hover:w-10" /></p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    ),
    featured: d.featured.length > 0 && (
      <section key="feat" className="container-x mt-24">
        <SectionHeading eyebrow="Hand-picked by our chefs" title="Chef's Featured" href="/menu" linkLabel="View full menu" />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{d.featured.map((i: any, n: number) => <MenuCard key={i._id} item={i} symbol={sym} index={n} />)}</div>
      </section>
    ),
    offers: d.offers.length > 0 && (
      <section key="off" className="mt-24 bg-brand-50 py-16">
        <div className="container-x">
          <SectionHeading eyebrow="Save more on every order" title="Special Offers" href="/offers" linkLabel="All offers" />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {d.offers.map((o: any, i: number) => (
              <Reveal key={o._id} delay={i * 0.08}>
                <div className="card card-lift relative h-full overflow-hidden border-2 border-dashed border-brand-500/40 p-5">
                  <Scissors className="absolute right-3 top-3 h-4 w-4 text-brand-500/50" />
                  <Tag className="h-5 w-5 text-brand-500" />
                  <p className="mt-2 text-3xl font-extrabold text-brand-600">{o.type === "percent" ? `${o.value}% OFF` : `${sym}${o.value} OFF`}</p>
                  <p className="muted mt-1 text-sm">{o.description}</p>
                  <p className="mt-4 inline-block rounded-lg bg-brand-500 px-3 py-1 font-mono text-sm font-bold tracking-wider text-white">{o.code}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    ),
    popular: d.popular.length > 0 && (
      <section key="pop" className="container-x mt-24">
        <SectionHeading eyebrow="Guest favourites" title="Most Loved Dishes" href="/menu" linkLabel="Order now" />
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{d.popular.map((i: any, n: number) => <MenuCard key={i._id} item={i} symbol={sym} index={n} />)}</div>
      </section>
    ),
    story: s.story && (
      <section key="story" className="container-x mt-28 grid items-center gap-12 md:grid-cols-2">
        <Reveal from="left">
          <div className="relative">
            <div className="absolute -bottom-4 -left-4 h-full w-full rounded-3xl border-2 border-brand-500/40" />
            <FoodImage src={s.storyImageUrl || s.heroImageUrl} alt="Our restaurant" className="relative aspect-[4/3] w-full rounded-3xl shadow-2xl" />
          </div>
        </Reveal>
        <Reveal from="right">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-brand-500"><span className="h-px w-8 bg-brand-500" />Our story</p>
          <h2 className="h-display mt-3 text-3xl font-bold sm:text-4xl">{s.tagline}</h2>
          <p className="muted mt-5 line-clamp-6 whitespace-pre-line leading-relaxed">{s.story}</p>
          <Link href="/about" className="btn-ghost mt-7">Read more</Link>
        </Reveal>
      </section>
    ),
    reviews: d.reviews.length > 0 && (
      <section key="rev" className="container-x mt-28">
        <SectionHeading eyebrow="Kind words" title="What Guests Say" center />
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {d.reviews.slice(0, 6).map((r: any, i: number) => (
            <Reveal key={r._id} delay={(i % 3) * 0.1}>
              <figure className="card card-lift relative h-full p-6">
                <Quote className="absolute right-4 top-4 h-8 w-8 text-brand-500/15" />
                <Stars n={r.rating} />
                <blockquote className="mt-3 text-sm leading-relaxed">“{r.comment}”</blockquote>
                <figcaption className="mt-4 flex items-center gap-2 text-sm font-semibold"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-white">{String(r.name || "?").charAt(0).toUpperCase()}</span>{r.name}</figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
        <div className="mt-8 text-center"><Link href="/contact#reviews" className="btn-ghost">Write a review</Link></div>
      </section>
    ),
    hours: (
      <section key="hours" className="container-x mt-28 grid gap-6 md:grid-cols-2">
        <Reveal from="left">
          <div className="card h-full p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold"><Clock className="h-5 w-5 text-brand-500" /> Opening Hours</h2>
            <ul className="mt-4 divide-y divide-[rgb(var(--line))] text-sm">
              {(s.openingHours ?? []).map((h: any) => <li key={h.day} className="flex justify-between py-2"><span className="font-medium">{h.day}</span><span className="muted">{h.closed ? "Closed" : `${h.open} – ${h.close}`}</span></li>)}
            </ul>
          </div>
        </Reveal>
        <Reveal from="right">
          <div className="card h-full overflow-hidden">
            <div className="p-6"><h2 className="flex items-center gap-2 text-xl font-bold"><MapPin className="h-5 w-5 text-brand-500" /> Find Us</h2><p className="muted mt-2 text-sm">{s.address}</p></div>
            {s.mapEmbedUrl ? <iframe title="Map" src={s.mapEmbedUrl} loading="lazy" className="h-64 w-full border-0" referrerPolicy="no-referrer-when-downgrade" /> : s.address ? <a className="btn-ghost m-6 mt-0" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`}>Open in Google Maps</a> : null}
          </div>
        </Reveal>
      </section>
    ),
  };

  return (
    <>
      {sections.map((k) => blocks[k] || null)}
      <section className="relative isolate mt-28 overflow-hidden bg-stone-950 py-24 text-center text-white">
        {s.heroImageUrl && <Image src={s.heroImageUrl} alt="" fill sizes="100vw" className="-z-20 object-cover opacity-40" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 to-brand-700/40" />
        <Reveal>
          <div className="container-x">
            <h2 className="h-display text-4xl font-bold sm:text-5xl">Hungry? Your table is waiting.</h2>
            <p className="mx-auto mt-3 max-w-lg text-white/75">Order online for delivery or pickup, or reserve a table in under a minute.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href="/menu" className="btn-primary animate-glow px-8 py-3.5 text-base">Order Now</Link><Link href="/reservations" className="btn border border-white/50 px-8 py-3.5 text-base text-white backdrop-blur hover:bg-white/10">Book a Table</Link></div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
