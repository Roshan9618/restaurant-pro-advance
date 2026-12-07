import type { Metadata } from "next";
import MenuBrowser from "@/components/site/MenuBrowser";

export const metadata: Metadata = { title: "Menu" };

export default function MenuPage({ searchParams }: { searchParams: { category?: string } }) {
  return (
    <div className="container-x py-10">
      <h1 className="h-display text-4xl font-bold">Our Menu</h1>
      <p className="muted mt-2">Freshly prepared. Customise portions and add-ons, then order for delivery or takeaway.</p>
      <div className="mt-6"><MenuBrowser initialCategory={searchParams.category} /></div>
    </div>
  );
}
