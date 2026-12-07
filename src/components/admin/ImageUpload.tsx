"use client";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { uploadImage } from "@/lib/client/admin";

export default function ImageUpload({ value, onChange, tag, label = "Image" }: { value?: string; onChange: (url: string, publicId?: string) => void; tag?: string; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true); setErr("");
    try { const r = await uploadImage(file, tag); onChange(r.url, r.publicId); }
    catch (e: any) { setErr(e.message || "Upload failed"); }
    setBusy(false); if (ref.current) ref.current.value = "";
  };
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-3">
        <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[rgb(var(--line))] bg-brand-50">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 muted" />}
          {busy && <div className="absolute inset-0 flex items-center justify-center bg-black/40"><Loader2 className="h-5 w-5 animate-spin text-white" /></div>}
        </div>
        <div className="space-y-1.5">
          <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          <button type="button" className="btn-ghost btn-sm" onClick={() => ref.current?.click()} disabled={busy}>{value ? "Replace" : "Upload"} (Cloudinary)</button>
          {value && <button type="button" className="ml-2 inline-flex items-center gap-1 text-xs text-red-600" onClick={() => onChange("", "")}><X className="h-3 w-3" /> Remove</button>}
          {err && <p className="text-xs text-red-600" role="alert">{err}</p>}
        </div>
      </div>
    </div>
  );
}
