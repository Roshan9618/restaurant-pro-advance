"use client";
import { useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, rangeQuery } from "@/lib/client/admin";
import { DateFilter, PageHeader, Stat, inr } from "@/components/admin/ui";

const C = ["#c2410c", "#0f766e", "#7c3aed", "#ca8a04", "#2563eb", "#db2777", "#475569", "#16a34a"];
const axis = { stroke: "currentColor", fontSize: 11, tickLine: false, axisLine: false } as const;
const tip = { contentStyle: { borderRadius: 12, border: "1px solid rgb(var(--line))", background: "rgb(var(--surface))", color: "rgb(var(--ink))", fontSize: 12 } };
const grid = <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.12} vertical={false} />;

function Chart({ title, note, empty, height = 260, children }: { title: string; note?: string; empty: boolean; height?: number; children: React.ReactElement }) {
  return (
    <div className="card p-4">
      <h3 className="font-semibold">{title}</h3>{note && <p className="muted text-xs">{note}</p>}
      <div className="mt-3" style={{ height }}>
        {empty ? <div className="muted flex h-full items-center justify-center text-sm">No data in this period</div> : <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>}
      </div>
    </div>
  );
}

const pretty = (s: string) => (s ?? "").replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export default function Analytics() {
  const [f, setF] = useState<{ range: string; from?: string; to?: string }>({ range: "30d" });
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (f.range === "custom" && !(f.from && f.to)) return;
    setD(null);
    api<any>(`/api/admin/analytics?${rangeQuery(f)}`).then((r) => (r.ok ? (setD(r), setErr("")) : setErr(r.error || "Failed to load")));
  }, [f]);

  if (err) return <p className="text-red-600">{err}</p>;
  const s = d?.summary;
  const pm = d?.paymentMethods?.map((p: any) => ({ ...p, name: pretty(p.name) }));

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" subtitle={d ? `Grouped by ${d.bucket}` : undefined}><DateFilter value={f} onChange={setF} /></PageHeader>
      {!d ? <div className="grid gap-4 lg:grid-cols-2">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="card h-72 animate-pulse" />)}</div> : (<>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Gross sales" value={inr(s.grossSales)} />
          <Stat label="Discounts" value={inr(s.discounts)} />
          <Stat label="Refunds" value={inr(s.refunds)} />
          <Stat label="Net revenue" value={inr(s.netRevenue)} sub={`Taxes ${inr(s.taxes)} reported separately`} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Chart title="1–2. Visitors" note="Unique visitors and page views over time" empty={!d.dailyVisitors.length}>
            <AreaChart data={d.dailyVisitors}>{grid}<XAxis dataKey="date" {...axis} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tip} /><Legend />
              <Area dataKey="visitors" name="Unique visitors" stroke={C[0]} fill={C[0]} fillOpacity={0.15} /><Area dataKey="pageViews" name="Page views" stroke={C[1]} fill={C[1]} fillOpacity={0.1} /></AreaChart>
          </Chart>
          <Chart title="3. Orders" note="Placed vs cancelled" empty={!d.ordersSeries.length}>
            <BarChart data={d.ordersSeries}>{grid}<XAxis dataKey="date" {...axis} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tip} /><Legend />
              <Bar dataKey="placed" name="Placed" fill={C[0]} radius={[4, 4, 0, 0]} /><Bar dataKey="cancelled" name="Cancelled" fill={C[6]} radius={[4, 4, 0, 0]} /></BarChart>
          </Chart>
          <Chart title="4. Revenue over time" note="Gross, discounts and net shown separately" empty={!d.revenueSeries.length}>
            <LineChart data={d.revenueSeries}>{grid}<XAxis dataKey="date" {...axis} /><YAxis {...axis} /><Tooltip {...tip} formatter={(v: any) => inr(v)} /><Legend />
              <Line dataKey="gross" name="Gross sales" stroke={C[4]} dot={false} strokeWidth={2} /><Line dataKey="discounts" name="Discounts" stroke={C[3]} dot={false} /><Line dataKey="refunds" name="Refunds" stroke={C[5]} dot={false} /><Line dataKey="net" name="Net revenue" stroke={C[0]} dot={false} strokeWidth={2.5} /></LineChart>
          </Chart>
          <Chart title="5. Average order value" note="After discounts" empty={!d.revenueSeries.length}>
            <LineChart data={d.revenueSeries}>{grid}<XAxis dataKey="date" {...axis} /><YAxis {...axis} /><Tooltip {...tip} formatter={(v: any) => inr(v)} /><Line dataKey="aov" name="AOV" stroke={C[2]} strokeWidth={2.5} dot={false} /></LineChart>
          </Chart>
          <Chart title="6. Category performance" note="Revenue by food category" empty={!d.categoryPerformance.length}>
            <BarChart data={d.categoryPerformance} layout="vertical" margin={{ left: 20 }}>{grid}<XAxis type="number" {...axis} /><YAxis type="category" dataKey="name" width={100} {...axis} /><Tooltip {...tip} formatter={(v: any) => inr(v)} /><Bar dataKey="revenue" name="Revenue" fill={C[1]} radius={[0, 4, 4, 0]} /></BarChart>
          </Chart>
          <Chart title="7–8. Top selling dishes" note="By quantity sold" empty={!d.topItems.length}>
            <BarChart data={d.topItems} layout="vertical" margin={{ left: 40 }}>{grid}<XAxis type="number" {...axis} allowDecimals={false} /><YAxis type="category" dataKey="name" width={130} {...axis} /><Tooltip {...tip} /><Bar dataKey="qty" name="Qty sold" fill={C[0]} radius={[0, 4, 4, 0]} /></BarChart>
          </Chart>
          <Chart title="9. Customer acquisition" note="New customer records" empty={!d.customerAcquisition.length}>
            <BarChart data={d.customerAcquisition}>{grid}<XAxis dataKey="date" {...axis} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tip} /><Bar dataKey="customers" name="New customers" fill={C[2]} radius={[4, 4, 0, 0]} /></BarChart>
          </Chart>
          <Chart title="10. Device statistics" note="Sessions by device" empty={!d.devices.length}>
            <PieChart><Pie data={d.devices} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>{d.devices.map((_: any, i: number) => <Cell key={i} fill={C[i % C.length]} />)}</Pie><Tooltip {...tip} /><Legend /></PieChart>
          </Chart>
          <Chart title="11. Traffic sources" note="Sessions by source / UTM source" empty={!d.trafficSources.length}>
            <BarChart data={d.trafficSources} layout="vertical" margin={{ left: 30 }}>{grid}<XAxis type="number" {...axis} allowDecimals={false} /><YAxis type="category" dataKey="name" width={110} {...axis} /><Tooltip {...tip} /><Bar dataKey="value" name="Sessions" fill={C[4]} radius={[0, 4, 4, 0]} /></BarChart>
          </Chart>
          <Chart title="12. Cart activity" note="Add-to-cart and checkout starts" empty={!d.cartActivity.length}>
            <LineChart data={d.cartActivity}>{grid}<XAxis dataKey="date" {...axis} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tip} /><Legend /><Line dataKey="addToCart" name="Added to cart" stroke={C[0]} strokeWidth={2} dot={false} /><Line dataKey="checkoutStarts" name="Checkout starts" stroke={C[1]} strokeWidth={2} dot={false} /></LineChart>
          </Chart>
          <Chart title="13. Checkout conversion" note={`${d.checkoutConversion}% of checkout starts became orders`} empty={d.funnel.every((x: any) => !x.value)}>
            <BarChart data={d.funnel} layout="vertical" margin={{ left: 40 }}>{grid}<XAxis type="number" {...axis} allowDecimals={false} /><YAxis type="category" dataKey="stage" width={120} {...axis} /><Tooltip {...tip} /><Bar dataKey="value" name="Count" fill={C[3]} radius={[0, 4, 4, 0]} /></BarChart>
          </Chart>
          <Chart title="14. Payment methods" note="Orders per method" empty={!pm?.length}>
            <PieChart><Pie data={pm} dataKey="orders" nameKey="name" outerRadius={90} label>{pm.map((_: any, i: number) => <Cell key={i} fill={C[i % C.length]} />)}</Pie><Tooltip {...tip} /><Legend /></PieChart>
          </Chart>
          <Chart title="15. Reservation statistics" note="By status" empty={!d.reservationStats.length}>
            <BarChart data={d.reservationStats.map((r: any) => ({ ...r, name: pretty(r.name) }))}>{grid}<XAxis dataKey="name" {...axis} /><YAxis {...axis} allowDecimals={false} /><Tooltip {...tip} /><Bar dataKey="value" name="Reservations" fill={C[5]} radius={[4, 4, 0, 0]} /></BarChart>
          </Chart>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold">16. Customer repeat purchase rate</h3>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <Stat label="Customers who ordered" value={d.repeatPurchase.customers} />
            <Stat label="Repeat customers (2+ orders)" value={d.repeatPurchase.repeatCustomers} />
            <Stat label="Repeat purchase rate" value={`${d.repeatPurchase.rate}%`} />
          </div>
        </div>
      </>)}
    </div>
  );
}
