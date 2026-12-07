"use client";
import Image from "next/image";
import { useState } from "react";

const EMOJI = ["🍛", "🍕", "🍔", "🥗", "🍜", "🍰", "🥘", "🍗", "🌮", "🍣", "🥟", "☕"];
const hash = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0);

/**
 * Real photo (Cloudinary / Unsplash) with a soft shimmer behind it while loading.
 * If the photo is missing or fails to load, a branded emoji placeholder is shown instead of a broken image.
 */
export default function FoodImage({ src, alt, className = "", priority = false, sizes = "(max-width:768px) 100vw, 33vw", imgClassName = "" }: { src?: string | null; alt: string; className?: string; priority?: boolean; sizes?: string; imgClassName?: string }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <div className={`relative overflow-hidden bg-gradient-to-br from-brand-50 to-stone-200 dark:to-stone-800 ${className}`}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} onError={() => setFailed(true)} className={`object-cover transition duration-700 ease-out group-hover:scale-110 ${imgClassName}`} />
      </div>
    );
  }
  const h = hash(alt);
  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-brand-50 to-brand-500/30 ${className}`} role="img" aria-label={alt}>
      <span className="text-5xl opacity-80" style={{ transform: `rotate(${(h % 20) - 10}deg)` }}>{EMOJI[h % EMOJI.length]}</span>
    </div>
  );
}
