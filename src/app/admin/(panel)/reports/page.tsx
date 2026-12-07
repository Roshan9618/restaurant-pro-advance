"use client";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { api, rangeQuery } from "@/lib/client/admin";
import { DateFilter, PageHeader } from "@/components/admin/ui";

const TYPES: [string, string][] = [["daily", "Daily sales"], ["monthly", "Monthly sales"], ["food", "Food performance"], ["customers", "Customers"], ["orders", "Orders"], ["reservations", "Reservations"]];

export default function Reports() {
  const [type, setType] = useState("daily");
  const [f, setF] = useState<{ range: string; from?: string; to?: string }>({ range: "30d" });
  const [rows, setRows] = useState<Record<string, any>[] | null>(null);
  const [err, setErr] = useState("");
  const qs = `type=${type}&${rangeQuery(f)}`;

  useEffect(() => {
    if (f.range === "custom" && !(f.from && f.to)) return;
    setRows(null);
    api<any>(`/api/admin/reports?${qs}`).then((r) => (r.ok ? (setRows(r.rows), setErr("")) : setErr(r.error || "Failed")));
  }, [qs, f.range, f.from, f.to]);

  const cols = rows?.[0] ? Object.keys(rows[0]) : [];
  const money = /sales|discount|tax|delivery|refund|revenue|spent|subtotal|total/i;

  return (
    <div>
      <PageHeader title="Reports" subtitle="Net revenue = gross sales − discounts − refunds. Taxes and delivery charges are listed separately."><DateFilter value={f} onChange={setF} />
        <a className="btn-primary" href={`/api/admin/reports?${qs}&format=csv`}><Download className="h-4 w-4" /> Export CSV</a></PageHeader>
      <div className="mb-5 flex flex-wrap gap-2">{TYPES.map(([k, l]) => <button key={k} onClick={() => setType(k)} className={`rounded-full border px-4 py-1.5 text-sm ${type === k ? "border-brand-500 bg-brand-500 text-white" : "border-[rgb(var(--line))]"}`}>{l}</button>)}</div>
      {err && <p className="text-red-600">{err}</p>}
      {!rows && !err ? <div className="card h-60 animate-pulse" /> : rows && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-[rgb(var(--line))] text-xs uppercase muted"><tr>{cols.map((c) => <th key={c} className="px-4 py-3 font-medium">{c.replace(/_/g, " ")}</th>)}</tr></thead>
            <tbody className="divide-y divide-[rgb(var(--line))]">{rows.slice(0, 500).map((r, i) => <tr key={i}>{cols.map((c) => <td key={c} className="px-4 py-2.5">{typeof r[c] === "number" && money.test(c) ? `₹${r[c].toLocaleString("en-IN")}` : String(r[c] ?? "")}</td>)}</tr>)}</tbody>
          </table>
          {!rows.length && <p className="muted p-8 text-center text-sm">No data for this period.</p>}
          {rows.length > 500 && <p className="muted p-3 text-center text-xs">Showing first 500 rows. Export CSV for everything.</p>}
        </div>
      )}
    </div>
  );
}
