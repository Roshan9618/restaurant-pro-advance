import { getSettings, getPixelSettings } from "@/lib/settings";
import { CartProvider } from "@/components/cart";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import { ConsentBanner, MetaPixel, PageTracker } from "@/components/site/tracking";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, p] = await Promise.all([getSettings(), getPixelSettings()]);
  const cfg = { enabled: !!p.enabled, pixelId: p.pixelId || "", requireConsent: p.requireConsent !== false };
  const nav = s.navigation?.length ? s.navigation : [{ label: "Home", href: "/" }, { label: "Menu", href: "/menu" }, { label: "Offers", href: "/offers" }, { label: "Reserve", href: "/reservations" }, { label: "Gallery", href: "/gallery" }, { label: "About", href: "/about" }, { label: "Contact", href: "/contact" }];
  return (
    <CartProvider currency={s.currency} symbol={s.currencySymbol}>
      <Header name={s.name} logoUrl={s.logoUrl} nav={nav} />
      <main className="min-h-[70vh]">{children}</main>
      <Footer s={s} nav={nav} />
      <PageTracker />
      <MetaPixel cfg={cfg} />
      <ConsentBanner cfg={cfg} />
    </CartProvider>
  );
}
