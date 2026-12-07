"use client";
import { useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";

const TABS = [["", "All"], ["food", "Food"], ["interior", "Interior"], ["exterior", "Exterior"], ["events", "Events"], ["special", "Special occasions"]] as const;

export default function GalleryGrid({ items }: { items: { _id: string; url: string; tag: string }[] }) {
  const [tab, setTab] = useState("");
  const [lightbox, setLightbox] = useState<string | null>(null);
  const shown = items.filter((i) => !tab || i.tag === `gallery:${tab}`);
  return (
    <>
      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map(([k, label]) => <button key={k} onClick={() => setTab(k)} className={`rounded-full border px-4 py-1.5 text-sm ${tab === k ? "border-brand-500 bg-brand-500 text-white" : "border-[rgb(var(--line))]"}`}>{label}</button>)}
      </div>
      {!shown.length && <p className="muted py-16 text-center">No photos in this category yet.</p>}
      <div className="mt-6 columns-2 gap-3 md:columns-3 lg:columns-4">
        {shown.map((i) => (
          <button key={i._id} onClick={() => setLightbox(i.url)} className="mb-3 block w-full overflow-hidden rounded-2xl">
            <Image src={i.url} alt="Gallery photo" width={600} height={600} loading="lazy" className="h-auto w-full transition hover:scale-105" />
          </button>
        ))}
      </div>
      {lightbox && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4" onClick={() => setLightbox(null)} role="dialog" aria-modal="true">
          <button className="absolute right-4 top-4 rounded-full bg-white/20 p-2 text-white" aria-label="Close"><X /></button>
          <Image src={lightbox} alt="Gallery photo enlarged" width={1400} height={1000} className="max-h-[90vh] w-auto rounded-xl object-contain" />
        </div>
      )}
    </>
  );
}
