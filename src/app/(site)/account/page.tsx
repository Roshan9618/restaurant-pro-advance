import type { Metadata } from "next";
import AccountClient from "@/components/site/AccountClient";

export const metadata: Metadata = { title: "My Account", robots: { index: false } };

export default function Account() {
  return (
    <div className="container-x max-w-4xl py-10">
      <AccountClient />
    </div>
  );
}
