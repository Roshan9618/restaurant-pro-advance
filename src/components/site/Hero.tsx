"use client";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ChevronDown, CalendarCheck, ShoppingBag } from "lucide-react";

type Stat = { value: string; label: string };

export default function Hero({ name, logoUrl, welcome, title, subtitle, image, stats }: { name: string; logoUrl?: string; welcome?: string; title: string; subtitle?: string; image?: string; stats: Stat[] }) {
  const words = (title || name).split(" ");
  return (
    <section className="relative isolate -mt-16 flex min-h-[94vh] items-center overflow-hidden bg-stone-950 text-white">
      {image ? <Image src={image} alt="" fill priority sizes="100vw" className="-z-20 animate-kenburns object-cover" /> : <div className="absolute inset-0 -z-20 bg-gradient-to-br from-brand-700 via-stone-900 to-black" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/70 via-black/45 to-black/85" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_30%,rgb(var(--brand-500)/0.35),transparent_55%)]" />
      <div className="pointer-events-none absolute -right-24 top-1/4 -z-10 h-72 w-72 animate-floaty rounded-full bg-brand-500/25 blur-3xl" />

      <div className="container-x pb-28 pt-28">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="mb-6 flex items-center gap-3">
          {logoUrl && <Image src={logoUrl} alt={`${name} logo`} width={52} height={52} className="h-13 w-13 rounded-full border-2 border-white/40 object-cover" />}
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.22em] backdrop-blur">{welcome || name}</span>
        </motion.div>

        <h1 className="h-display max-w-4xl text-5xl font-bold leading-[1.05] sm:text-7xl lg:text-8xl" aria-label={title}>
          {words.map((w, i) => (
            <span key={i} className="mr-[0.25em] inline-block overflow-hidden align-bottom">
              <motion.span className="inline-block" initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.25 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}>{w}</motion.span>
            </span>
          ))}
        </h1>

        {subtitle && <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + words.length * 0.12 + 0.2, duration: 0.7 }} className="mt-6 max-w-xl text-lg text-white/80 sm:text-xl">{subtitle}</motion.p>}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + words.length * 0.12 + 0.4, duration: 0.7 }} className="mt-9 flex flex-wrap gap-3">
          <Link href="/menu" className="btn-primary animate-glow px-8 py-3.5 text-base"><ShoppingBag className="h-5 w-5" /> Order Now</Link>
          <Link href="/reservations" className="btn border border-white/40 bg-white/10 px-8 py-3.5 text-base text-white backdrop-blur hover:bg-white/20"><CalendarCheck className="h-5 w-5" /> Book a Table</Link>
        </motion.div>
      </div>

      {!!stats.length && (
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3, duration: 0.8 }} className="absolute inset-x-0 bottom-0 border-t border-white/15 bg-black/35 backdrop-blur-md">
          <div className="container-x grid grid-cols-2 gap-4 py-4 sm:grid-cols-4">
            {stats.map((s) => (<div key={s.label} className="text-center sm:text-left"><p className="text-xl font-bold sm:text-2xl">{s.value}</p><p className="text-xs uppercase tracking-wider text-white/65">{s.label}</p></div>))}
          </div>
        </motion.div>
      )}
      <ChevronDown className="absolute bottom-24 left-1/2 hidden h-6 w-6 -translate-x-1/2 animate-bounce text-white/70 sm:block" aria-hidden />
    </section>
  );
}
