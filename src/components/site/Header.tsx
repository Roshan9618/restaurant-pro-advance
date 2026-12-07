"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, Moon, ShoppingBag, Sun, User, X, UtensilsCrossed } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCart } from "@/components/cart";

export default function Header({ name, logoUrl, nav }: { name: string; logoUrl?: string; nav: { label: string; href: string }[] }) {
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  const { count } = useCart();

  useEffect(() => { setDark(document.documentElement.classList.contains("dark")); }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const toggle = () => {
    const next = !dark; setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("theme", next ? "dark" : "light"); } catch {}
  };

  const onHero = path === "/" && !scrolled && !open;
  const hov = onHero ? "hover:bg-white/15" : "hover:bg-brand-50";
  return (
    <header className={`sticky top-0 z-50 border-b transition duration-300 ${scrolled ? "bg-[rgb(var(--bg))]/90 backdrop-blur border-[rgb(var(--line))] shadow-sm" : "bg-transparent border-transparent"} ${onHero ? "text-white" : ""}`}>
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold h-display">
          {logoUrl ? <Image src={logoUrl} alt={name} width={36} height={36} className="h-9 w-9 rounded-full object-cover" /> : <UtensilsCrossed className="h-6 w-6 text-brand-500" />}
          <span className="truncate">{name}</span>
        </Link>
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={`text-sm font-medium transition hover:text-brand-500 ${path === n.href ? "text-brand-500" : ""}`}>{n.label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <button onClick={toggle} className={`rounded-full p-2 ${hov}`} aria-label="Toggle dark mode">{dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</button>
          <Link href="/account" className={`rounded-full p-2 ${hov}`} aria-label="Account"><User className="h-5 w-5" /></Link>
          <Link href="/checkout" className={`relative rounded-full p-2 ${hov}`} aria-label={`Cart, ${count} items`}>
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white">{count}</span>}
          </Link>
          <Link href="/menu" className="btn-primary ml-2 hidden sm:inline-flex">Order Now</Link>
          <button className={`rounded-full p-2 ${hov} lg:hidden`} onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-[rgb(var(--line))] bg-[rgb(var(--bg))] lg:hidden" aria-label="Mobile">
            <div className="container-x flex flex-col py-3">
              {nav.map((n) => <Link key={n.href} href={n.href} className="rounded-lg px-2 py-3 text-base font-medium hover:bg-brand-50">{n.label}</Link>)}
              <Link href="/track" className="rounded-lg px-2 py-3 text-base font-medium hover:bg-brand-50">Track Order</Link>
              <Link href="/menu" className="btn-primary mt-2">Order Now</Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
