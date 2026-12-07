import type { Metadata } from "next";
import { Award, Eye, Target } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { getGallery } from "@/lib/data";
import FoodImage from "@/components/site/FoodImage";
import Reveal from "@/components/site/Reveal";

export const metadata: Metadata = { title: "About Us" };

export default async function About() {
  const [s, gallery] = await Promise.all([getSettings(), getGallery()]);
  const photos = gallery.filter((g: any) => /interior|exterior/.test(g.tag)).slice(0, 6);
  return (
    <div className="container-x py-12">
      <Reveal><h1 className="h-display text-4xl font-bold sm:text-5xl">About {s.name}</h1><p className="muted mt-3 max-w-2xl text-lg">{s.tagline}</p></Reveal>
      {s.story && <section className="mt-10 grid gap-8 md:grid-cols-2"><div><h2 className="h-display text-2xl font-bold">Our Story</h2><p className="muted mt-3 whitespace-pre-line leading-relaxed">{s.story}</p></div>{s.history && <div><h2 className="h-display text-2xl font-bold">Our History</h2><p className="muted mt-3 whitespace-pre-line leading-relaxed">{s.history}</p></div>}</section>}

      {(s.mission || s.vision) && (
        <section className="mt-12 grid gap-5 md:grid-cols-2">
          {s.mission && <div className="card p-6"><Target className="h-6 w-6 text-brand-500" /><h3 className="mt-3 text-xl font-bold">Mission</h3><p className="muted mt-2 text-sm leading-relaxed">{s.mission}</p></div>}
          {s.vision && <div className="card p-6"><Eye className="h-6 w-6 text-brand-500" /><h3 className="mt-3 text-xl font-bold">Vision</h3><p className="muted mt-2 text-sm leading-relaxed">{s.vision}</p></div>}
        </section>
      )}

      {s.qualityInfo && <section className="mt-12 rounded-3xl bg-brand-50 p-8"><Award className="h-7 w-7 text-brand-500" /><h2 className="h-display mt-3 text-2xl font-bold">Food Quality</h2><p className="muted mt-2 whitespace-pre-line leading-relaxed">{s.qualityInfo}</p></section>}

      {!!s.chefs?.length && (
        <section className="mt-14">
          <h2 className="h-display text-3xl font-bold">Meet Our Chefs</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {s.chefs.map((c: any, i: number) => (
              <div key={i} className="card overflow-hidden"><FoodImage src={c.photoUrl} alt={c.name} className="aspect-[4/3] w-full" /><div className="p-5"><h3 className="text-lg font-bold">{c.name}</h3><p className="text-sm font-medium text-brand-500">{c.role}</p><p className="muted mt-2 text-sm">{c.bio}</p></div></div>
            ))}
          </div>
        </section>
      )}

      {!!photos.length && (
        <section className="mt-14"><h2 className="h-display text-3xl font-bold">Inside {s.name}</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">{photos.map((p: any) => <FoodImage key={p._id} src={p.url} alt="Restaurant" className="aspect-[4/3] rounded-2xl" />)}</div>
        </section>
      )}
    </div>
  );
}
