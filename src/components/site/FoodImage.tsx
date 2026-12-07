import Image from "next/image";

const EMOJI = ["🍛", "🍕", "🍔", "🥗", "🍜", "🍰", "🥘", "🍗", "🌮", "🍣", "🥟", "☕"];
const hash = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0);

/** Shows the real photo when one is uploaded (Cloudinary), otherwise a tasteful branded placeholder. */
export default function FoodImage({ src, alt, className = "", priority = false, sizes = "(max-width:768px) 100vw, 33vw" }: { src?: string | null; alt: string; className?: string; priority?: boolean; sizes?: string }) {
  if (src) return <div className={`relative overflow-hidden ${className}`}><Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover transition duration-500 group-hover:scale-105" /></div>;
  const h = hash(alt);
  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-brand-50 to-brand-500/30 ${className}`} role="img" aria-label={alt}>
      <span className="text-5xl opacity-80" style={{ transform: `rotate(${(h % 20) - 10}deg)` }}>{EMOJI[h % EMOJI.length]}</span>
    </div>
  );
}
