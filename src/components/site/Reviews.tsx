"use client";
import { useState } from "react";
import { Star } from "lucide-react";

export const Stars = ({ n, size = 16 }: { n: number; size?: number }) => (
  <span className="inline-flex" aria-label={`${n} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => <Star key={i} width={size} height={size} className={i <= Math.round(n) ? "fill-amber-400 text-amber-400" : "text-stone-300"} />)}
  </span>
);

export function ReviewForm() {
  const [rating, setRating] = useState(5);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, rating, comment, website }) }).then((r) => r.json()).catch(() => null);
    setBusy(false);
    if (r?.ok) { setMsg({ ok: true, text: r.message || "Thank you!" }); setName(""); setComment(""); }
    else setMsg({ ok: false, text: r?.error || "Could not submit review" });
  };

  return (
    <form onSubmit={submit} className="card space-y-3 p-5">
      <h3 className="text-lg font-semibold">Write a review</h3>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <button type="button" key={i} onClick={() => setRating(i)} aria-label={`${i} stars`} aria-checked={rating === i} role="radio"><Star className={`h-7 w-7 ${i <= rating ? "fill-amber-400 text-amber-400" : "text-stone-300"}`} /></button>
        ))}
      </div>
      <input className="input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} />
      <textarea className="input min-h-24" placeholder="Tell us about your experience" value={comment} onChange={(e) => setComment(e.target.value)} required minLength={5} maxLength={1000} />
      <input tabIndex={-1} autoComplete="off" className="hidden" aria-hidden name="website" value={website} onChange={(e) => setWebsite(e.target.value)} />
      <button className="btn-primary" disabled={busy}>{busy ? "Submitting…" : "Submit review"}</button>
      {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`} role="status">{msg.text}</p>}
    </form>
  );
}
