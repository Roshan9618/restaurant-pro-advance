/** Endless scrolling ribbon of real dish names. Pauses on hover; disabled for reduced-motion users via CSS. */
export default function Marquee({ items }: { items: string[] }) {
  if (items.length < 3) return null;
  const row = [...items, ...items];
  return (
    <div className="marquee overflow-hidden border-y border-[rgb(var(--line))] bg-brand-500 py-3 text-white" aria-hidden="true">
      <div className="animate-marquee flex w-max gap-10 whitespace-nowrap">
        {[...row, ...row].map((t, i) => (<span key={i} className="flex items-center gap-10 text-sm font-semibold uppercase tracking-[0.2em]">{t}<span className="text-white/60">✦</span></span>))}
      </div>
    </div>
  );
}
