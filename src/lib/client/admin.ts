"use client";

/** Thin fetch wrapper for admin APIs. Redirects to login when the session has expired. */
export async function api<T = any>(url: string, opts: { method?: string; body?: unknown } = {}): Promise<T & { ok: boolean; error?: string }> {
  try {
    const res = await fetch(url, {
      method: opts.method ?? "GET",
      headers: opts.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      cache: "no-store",
    });
    if (res.status === 401 && typeof window !== "undefined") { window.location.href = "/admin/login"; }
    return (await res.json()) as any;
  } catch {
    return { ok: false, error: "Network error" } as any;
  }
}

export const RANGES: [string, string][] = [
  ["today", "Today"], ["yesterday", "Yesterday"], ["7d", "Last 7 days"], ["30d", "Last 30 days"],
  ["90d", "Last 90 days"], ["6m", "Last 6 months"], ["12m", "Last 12 months"], ["custom", "Custom range"],
];

export const rangeQuery = (r: { range: string; from?: string; to?: string }) =>
  `range=${r.range}${r.range === "custom" && r.from && r.to ? `&from=${r.from}&to=${r.to}` : ""}`;

export const dt = (d?: string | Date) => (d ? new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—");

/** Uploads straight to Cloudinary using a server-signed request, then registers the asset. Returns url + publicId. */
export async function uploadImage(file: File, tag?: string): Promise<{ url: string; publicId: string }> {
  if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) throw new Error("Only image or video files are allowed");
  if (file.size > 20 * 1024 * 1024) throw new Error("File is larger than 20 MB");
  const sig = await api<any>("/api/admin/media/sign", { method: "POST" });
  if (!sig.ok) throw new Error(sig.error || "Upload is not available");
  const kind = file.type.startsWith("video/") ? "video" : "image";
  const fd = new FormData();
  fd.append("file", file);
  fd.append("api_key", sig.apiKey);
  fd.append("timestamp", String(sig.timestamp));
  fd.append("signature", sig.signature);
  fd.append("folder", sig.folder);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/${kind}/upload`, { method: "POST", body: fd });
  const out = await res.json();
  if (!res.ok) throw new Error(out?.error?.message || "Upload failed");
  const reg = await api<any>("/api/admin/media", { method: "POST", body: { publicId: out.public_id, resourceType: kind, tag } });
  if (!reg.ok) throw new Error(reg.error || "Could not register upload");
  return { url: out.secure_url, publicId: out.public_id };
}
