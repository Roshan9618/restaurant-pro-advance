"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { RANGES } from "@/lib/client/admin";

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-2xl font-bold">{title}</h1>{subtitle && <p className="muted mt-1 text-sm">{subtitle}</p>}</div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`card max-h-[92vh] w-full overflow-y-auto p-5 ${wide ? "max-w-3xl" : "max-w-lg"}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">{title}</h2><button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 hover:bg-brand-50"><X className="h-5 w-5" /></button></div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <label className="block"><span className="label">{label}</span>{children}{hint && <span className="muted mt-1 block text-xs">{hint}</span>}</label>;
}

export function Pager({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (p: number) => void }) {
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <span className="muted">{total} total</span>
      <div className="flex items-center gap-2">
        <button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <span>Page {page} / {Math.max(pages, 1)}</span>
        <button className="btn-ghost btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: string }) {
  const hasRows = Array.isArray(children) ? children.length > 0 : !!children;
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-[rgb(var(--line))] text-xs uppercase tracking-wide muted"><tr>{head.map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-[rgb(var(--line))]">{children}</tbody>
      </table>
      {!hasRows && <p className="muted p-8 text-center text-sm">{empty ?? "Nothing here yet."}</p>}
    </div>
  );
}

const TONES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800", confirmed: "bg-blue-100 text-blue-800", preparing: "bg-indigo-100 text-indigo-800", ready: "bg-cyan-100 text-cyan-800",
  out_for_delivery: "bg-purple-100 text-purple-800", delivered: "bg-green-100 text-green-800", cancelled: "bg-red-100 text-red-800", paid: "bg-green-100 text-green-800",
  unpaid: "bg-stone-200 text-stone-700", failed: "bg-red-100 text-red-800", refunded: "bg-orange-100 text-orange-800", partially_refunded: "bg-orange-100 text-orange-800",
  approved: "bg-green-100 text-green-800", rejected: "bg-red-100 text-red-800", completed: "bg-green-100 text-green-800", no_show: "bg-stone-200 text-stone-700",
  active: "bg-green-100 text-green-800", inactive: "bg-stone-200 text-stone-700",
};
export const Status = ({ s }: { s: string }) => <span className={`badge whitespace-nowrap capitalize ${TONES[s] ?? "bg-stone-200 text-stone-700"}`}>{s.replace(/_/g, " ")}</span>;

export function DateFilter({ value, onChange }: { value: { range: string; from?: string; to?: string }; onChange: (v: { range: string; from?: string; to?: string }) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Date range" className="input w-auto py-2" value={value.range} onChange={(e) => onChange({ ...value, range: e.target.value })}>
        {RANGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
      {value.range === "custom" && (<>
        <input aria-label="From date" type="date" className="input w-auto py-2" value={value.from ?? ""} onChange={(e) => onChange({ ...value, from: e.target.value })} />
        <input aria-label="To date" type="date" className="input w-auto py-2" value={value.to ?? ""} onChange={(e) => onChange({ ...value, to: e.target.value })} />
      </>)}
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: string; tone?: "good" | "bad" }) {
  return (
    <div className="card p-4">
      <p className="muted text-xs font-medium">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tone === "bad" ? "text-red-600" : tone === "good" ? "text-green-600" : ""}`}>{value}</p>
      {sub && <p className="muted mt-0.5 text-xs">{sub}</p>}
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 4000); return () => clearTimeout(t); }, [msg]);
  const node = msg ? <div role="status" className={`fixed bottom-5 left-1/2 z-[90] -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-medium text-white shadow-lg ${msg.ok ? "bg-green-600" : "bg-red-600"}`}>{msg.t}</div> : null;
  return { toast: (ok: boolean, t: string) => setMsg({ ok, t }), node };
}

export const inr = (n: number | null | undefined) => `₹${(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
export const bytes = (n: number | null | undefined) => {
  if (n == null) return "—";
  if (n < 1024) return `${n} B`;
  const u = ["KB", "MB", "GB", "TB"]; let i = -1; let v = n;
  do { v /= 1024; i++; } while (v >= 1024 && i < u.length - 1);
  return `${v.toFixed(v >= 100 ? 0 : 1)} ${u[i]}`;
};
