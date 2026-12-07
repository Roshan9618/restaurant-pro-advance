import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import CheckoutClient from "@/components/site/CheckoutClient";

export const metadata: Metadata = { title: "Cart & Checkout" };

export default async function Checkout() {
  const s = await getSettings();
  const pay = { cod: !!s.payments?.codEnabled, payAtRestaurant: !!s.payments?.payAtRestaurantEnabled, razorpay: !!s.payments?.razorpayEnabled };
  return (
    <div className="container-x py-10">
      <h1 className="h-display text-4xl font-bold">Your Cart</h1>
      <CheckoutClient pay={pay} delivery={s.delivery} symbol={s.currencySymbol} currency={s.currency} />
    </div>
  );
}
