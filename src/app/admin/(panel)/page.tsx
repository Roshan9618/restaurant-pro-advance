"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, dt, rangeQuery } from "@/lib/client/admin";
import { DateFilter, PageHeader, Stat, Status, inr } from "@/components/admin/ui";

export default function Dashboard() {
  const [f, setF] = useState<{ range: string; from?: string; to?: string }>({ range: "30d" });
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    if (f.range === "custom" && !(f.from && f.to)) return;
    const r = await api<any>(`/api/admin/dashboard?${rangeQuery(f)}`);
    r.ok ? (setD(r), setErr("")) : setErr(r.error || "Failed to load");
  }, [f]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const h = () => load(); window.addEventListener("rp-admin-new", h); return () => window.removeEventListener("rp-admin-new", h); }, [load]);

  if (err) return <p className="text-red-600">{err}</p>;
  if (!d) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="card h-24 animate-pulse" />)}</div>;
  const rv = d.revenue.range;

  return (
    <div className="space-y-8">
      <PageHeader title="Dashboard" subtitle="All numbers come from your database and analytics events."><DateFilter value={f} onChange={setF} /></PageHeader>
      {d.demoMode && <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Demo mode is ON – you are viewing sample data only. Turn it off in Settings to see real business numbers.</div>}

      <Section title="Traffic">
        <Stat label="Total visitors (sessions)" value={d.traffic.totalVisitors} />
        <Stat label="Unique visitors (estimated)" value={d.traffic.uniqueVisitors} />
        <Stat label="Page views" value={d.traffic.pageViews} />
        <Stat label="WhatsApp clicks" value={d.engagement.whatsappClicks} />
      </Section>

      <Section title="Orders">
        <Stat label="Total orders" value={d.orders.total} />
        <Stat label="Today's orders" value={d.orders.today} />
        <Stat label="Pending orders" value={d.orders.pending} tone={d.orders.pending ? "bad" : undefined} />
        <Stat label="Completed" value={d.orders.completed} tone="good" />
        <Stat label="Cancelled" value={d.orders.cancelled} />
        <Stat label="Average order value" value={inr(rv.averageOrderValue)} sub="after discounts" />
      </Section>

      <Section title="Revenue">
        <Stat label="Total revenue (net)" value={inr(rv.netRevenue)} sub="gross − discounts − refunds" />
        <Stat label="Today's revenue" value={inr(d.revenue.today.netRevenue)} />
        <Stat label="This month" value={inr(d.revenue.month.netRevenue)} />
        <Stat label="Gross sales" value={inr(rv.grossSales)} />
        <Stat label="Discounts" value={inr(rv.discounts)} />
        <Stat label="Taxes collected" value={inr(rv.taxes)} sub="not part of net revenue" />
        <Stat label="Refunds" value={inr(rv.refunds)} />
        <Stat label="Delivery charges" value={inr(rv.deliveryCharges)} />
      </Section>

      <Section title="Customers, reservations & funnel">
        <Stat label="Total reservations" value={d.reservations.total} />
        <Stat label="Pending reservations" value={d.reservations.pending} tone={d.reservations.pending ? "bad" : undefined} />
        <Stat label="Total customers" value={d.customers.total} />
        <Stat label="New customers" value={d.customers.new} />
        <Stat label="Contact inquiries" value={d.engagement.contactInquiries} />
        <Stat label="Cart additions" value={d.engagement.cartAdditions} />
        <Stat label="Checkout starts" value={d.engagement.checkoutStarts} />
        <Stat label="Successful purchases" value={d.engagement.successfulPurchases} />
      </Section>

      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Recent orders</h2><Link href="/admin/orders" className="text-sm font-semibold text-brand-500">View all →</Link></div>
        <div className="card divide-y divide-[rgb(var(--line))]">
          {d.recentOrders.length === 0 && <p className="muted p-6 text-center text-sm">No orders yet.</p>}
          {d.recentOrders.map((o: any) => (
            <div key={o._id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><div><p className="font-semibold">{o.orderNumber}</p><p className="muted text-xs">{o.customerSnapshot?.name} · {dt(o.createdAt)}</p></div><div className="flex items-center gap-3"><span className="font-semibold">{inr(o.total)}</span><Status s={o.status} /></div></div>
          ))}
        </div>
      </section>
    </div>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section><h2 className="mb-3 font-bold">{title}</h2><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div></section>
);
