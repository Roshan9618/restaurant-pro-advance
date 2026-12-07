import type { Metadata } from "next";
import TrackClient from "@/components/site/TrackClient";

export const metadata: Metadata = { title: "Your Order", robots: { index: false } };

export default function OrderPage({ params, searchParams }: { params: { number: string }; searchParams: { t?: string } }) {
  return (
    <div className="container-x max-w-3xl py-10">
      <TrackClient number={params.number} token={searchParams.t} />
    </div>
  );
}
