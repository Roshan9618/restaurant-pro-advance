import type { Metadata } from "next";
import { Inter, Poppins, Playfair_Display, Lora } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/settings";

// DB-driven settings are read on every request, so nothing here may be statically built.
export const dynamic = "force-dynamic";

const inter = Inter({ subsets: ["latin"], variable: "--f-inter", display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--f-poppins", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--f-playfair", display: "swap" });
const lora = Lora({ subsets: ["latin"], variable: "--f-lora", display: "swap" });
const SANS: Record<string, string> = { Inter: "--f-inter", Poppins: "--f-poppins" };
const DISPLAY: Record<string, string> = { "Playfair Display": "--f-playfair", Lora: "--f-lora" };

export async function generateMetadata(): Promise<Metadata> {
  try {
    const s = await getSettings();
    return {
      title: { default: s.seo?.title || `${s.name} – ${s.tagline}`, template: `%s | ${s.name}` },
      description: s.seo?.description || s.tagline,
      keywords: s.seo?.keywords,
      icons: s.faviconUrl ? { icon: s.faviconUrl } : undefined,
      openGraph: { title: s.seo?.title || s.name, description: s.seo?.description || s.tagline, images: s.seo?.ogImage ? [s.seo.ogImage] : undefined },
      metadataBase: process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : undefined,
    };
  } catch {
    return { title: "Restaurant" };
  }
}

function shades(hex: string) {
  const h = /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#c2410c";
  const n = parseInt(h.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const mix = (c: number, t: number, a: number) => Math.round(c + (t - c) * a);
  return {
    500: `${r} ${g} ${b}`,
    600: `${mix(r, 0, 0.2)} ${mix(g, 0, 0.2)} ${mix(b, 0, 0.2)}`,
    700: `${mix(r, 0, 0.4)} ${mix(g, 0, 0.4)} ${mix(b, 0, 0.4)}`,
    50: `${mix(r, 255, 0.92)} ${mix(g, 255, 0.92)} ${mix(b, 255, 0.92)}`,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let primary = "#c2410c", fs = "Inter", fd = "Playfair Display";
  try { const t = (await getSettings()).theme; primary = t?.primary || primary; fs = t?.fontSans || fs; fd = t?.fontDisplay || fd; } catch {}
  const c = shades(primary);
  const themeVars = `:root{--brand-50:${c[50]};--brand-500:${c[500]};--brand-600:${c[600]};--brand-700:${c[700]};--font-sans:var(${SANS[fs] ?? "--f-inter"});--font-display:var(${DISPLAY[fd] ?? "--f-playfair"})}`;
  const themeInit = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${poppins.variable} ${playfair.variable} ${lora.variable}`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeVars }} />
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
