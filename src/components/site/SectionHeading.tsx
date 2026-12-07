import Link from "next/link";
import Reveal from "./Reveal";

export default function SectionHeading({ eyebrow, title, href, linkLabel, center }: { eyebrow: string; title: string; href?: string; linkLabel?: string; center?: boolean }) {
  return (
    <Reveal>
      <div className={`flex flex-wrap items-end justify-between gap-3 ${center ? "flex-col items-center text-center" : ""}`}>
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-brand-500"><span className="h-px w-8 bg-brand-500" />{eyebrow}</p>
          <h2 className="h-display mt-2 text-3xl font-bold sm:text-4xl">{title}</h2>
        </div>
        {href && <Link href={href} className="group text-sm font-semibold text-brand-500">{linkLabel ?? "View all"} <span className="inline-block transition group-hover:translate-x-1">→</span></Link>}
      </div>
    </Reveal>
  );
}
