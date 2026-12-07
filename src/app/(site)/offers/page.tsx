import type { Metadata } from "next";
import Link from "next/link";
import { getOffers } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import CopyCode from "@/components/site/CopyCode";

export const metadata: Metadata = { title: "Offers & Coupons" };

export default async function Offers() {
  const [offers, s] = await Promise.all([getOffers(), getSettings()]);
  const sym = s.currencySymbol;
  return (
    <div className="container-x py-12">
      <h1 className="h-display text-4xl font-bold">Offers & Coupons</h1>
      <p className="muted mt-2">Apply a code at checkout.</p>
      {!offers.length && <p className="muted mt-10">No active offers right now. Check back soon!</p>}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {offers.map((o: any) => (
          <div key={o._id} className="card relative overflow-hidden p-6">
            <p className="text-3xl font-extrabold text-brand-500">{o.type === "percent" ? `${o.value}% OFF` : `${sym}${o.value} OFF`}</p>
            <p className="mt-2 text-sm">{o.description}</p>
            <ul className="muted mt-3 space-y-1 text-xs">
              {o.minOrder > 0 && <li>Minimum order {sym}{o.minOrder}</li>}
              {o.type === "percent" && o.maxDiscount && <li>Up to {sym}{o.maxDiscount} off</li>}
              {o.expiresAt && <li>Valid till {new Date(o.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</li>}
            </ul>
            <CopyCode code={o.code} />
          </div>
        ))}
      </div>
      <Link href="/menu" className="btn-primary mt-10">Start ordering</Link>
    </div>
  );
}
