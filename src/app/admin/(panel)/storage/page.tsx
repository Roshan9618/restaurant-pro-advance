"use client";
import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { api, dt } from "@/lib/client/admin";
import { PageHeader, Stat, Table, bytes } from "@/components/admin/ui";

function Meter({ pct }: { pct: number | null }) {
  if (pct == null) return null;
  const tone = pct >= 90 ? "bg-red-600" : pct >= 80 ? "bg-amber-500" : "bg-green-600";
  return <div className="mt-2"><div className="h-2.5 overflow-hidden rounded-full bg-[rgb(var(--line))]" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className={`h-full ${tone}`} style={{ width: `${Math.min(100, pct)}%` }} /></div><p className="muted mt-1 text-xs">{pct}% used</p></div>;
}

export default function Storage() {
  const [d, setD] = useState<any>(null); const [err, setErr] = useState("");
  const load = () => { setD(null); api<any>("/api/admin/storage").then((r) => (r.ok ? setD(r) : setErr(r.error || "Failed"))); };
  useEffect(load, []);
  if (err) return <p className="text-red-600">{err}</p>;
  if (!d) return <div className="grid gap-4 md:grid-cols-2"><div className="card h-60 animate-pulse" /><div className="card h-60 animate-pulse" /></div>;
  const { mongo: m, cloud: c } = d;

  return (
    <div className="space-y-8">
      <PageHeader title="Media & Storage" subtitle="Live figures from MongoDB and Cloudinary. Values the provider does not report are shown as “—”."><button className="btn-ghost" onClick={load}>Refresh</button></PageHeader>
      {d.warnings.map((w: string) => <div key={w} className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert"><AlertTriangle className="h-4 w-4" />{w}</div>)}

      <section><h2 className="mb-3 text-lg font-bold">Cloudinary</h2>
        {!c.configured ? <p className="muted card p-6 text-sm">Cloudinary is not configured. Add <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code> and <code>CLOUDINARY_API_SECRET</code>.</p> : c.error ? <p className="card p-6 text-sm text-red-600">Could not read Cloudinary usage: {c.error}</p> : (<>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card p-4"><p className="muted text-xs font-medium">Storage used</p><p className="mt-1 text-2xl font-bold">{bytes(c.storageUsedBytes)}</p><p className="muted text-xs">Limit: {c.storageLimitBytes ? bytes(c.storageLimitBytes) : "not reported"}{c.plan ? ` · ${c.plan} plan` : ""}</p><Meter pct={c.percent} /></div>
            <Stat label="Images" value={c.images ?? "—"} /><Stat label="Videos" value={c.videos ?? "—"} /><Stat label="Other files" value={c.files ?? "—"} />
          </div>
        </>)}
        <h3 className="mb-2 mt-6 font-semibold">Recent uploads</h3>
        <Table head={["Preview", "Public ID", "Type", "Size", "Uploaded"]} empty="No uploads recorded yet.">
          {d.recent.map((r: any) => <tr key={r._id}><td className="px-4 py-2">{r.resourceType === "image" ? <img src={r.url} alt="" className="h-10 w-10 rounded object-cover" /> : <span className="muted text-xs">{r.resourceType}</span>}</td><td className="px-4 py-2 font-mono text-xs">{r.publicId}</td><td className="px-4 py-2">{r.format ?? r.resourceType}</td><td className="px-4 py-2">{bytes(r.bytes)}</td><td className="px-4 py-2 text-xs">{dt(r.createdAt)}</td></tr>)}
        </Table>
      </section>

      <section><h2 className="mb-3 text-lg font-bold">MongoDB Atlas</h2>
        {m.status === "error" ? <p className="card p-6 text-sm text-red-600">Could not read database stats: {m.message}</p> : (<>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card p-4"><p className="muted text-xs font-medium">Storage used (data + indexes)</p><p className="mt-1 text-2xl font-bold">{bytes(m.usedBytes)}</p><p className="muted text-xs">{m.limitBytes ? `Configured limit: ${bytes(m.limitBytes)}` : "Set ATLAS_STORAGE_LIMIT_MB to see usage vs limit"}</p><Meter pct={m.percent} /></div>
            <Stat label="Documents" value={(m.objects ?? 0).toLocaleString("en-IN")} /><Stat label="Collections" value={m.collectionsCount} /><Stat label="Monitoring" value={<span className="text-green-600">Connected</span>} sub="live dbStats / collStats" />
          </div>
          <h3 className="mb-2 mt-6 font-semibold">Collection sizes</h3>
          <Table head={["Collection", "Documents", "Data size", "Storage size", "Index size"]}>
            {m.collections.map((x: any) => <tr key={x.name}><td className="px-4 py-2 font-mono text-xs">{x.name}</td><td className="px-4 py-2">{x.documents.toLocaleString("en-IN")}</td><td className="px-4 py-2">{bytes(x.dataSize)}</td><td className="px-4 py-2">{bytes(x.storageSize)}</td><td className="px-4 py-2">{bytes(x.indexSize)}</td></tr>)}
          </Table>
          <p className="muted mt-2 text-xs">Atlas does not expose your cluster tier's limit to the driver; the limit shown comes from the <code>ATLAS_STORAGE_LIMIT_MB</code> environment variable.</p>
        </>)}
      </section>
    </div>
  );
}
