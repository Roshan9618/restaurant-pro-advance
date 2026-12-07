import type { Metadata } from "next";
import TrackLookup from "@/components/site/TrackLookup";

export const metadata: Metadata = { title: "Track Order", robots: { index: false } };

export default function Track() {
  return (
    <div className="container-x max-w-xl py-12">
      <h1 className="h-display text-4xl font-bold">Track your order</h1>
      <p className="muted mt-2">Enter your order number and the phone number used at checkout.</p>
      <TrackLookup />
    </div>
  );
}
