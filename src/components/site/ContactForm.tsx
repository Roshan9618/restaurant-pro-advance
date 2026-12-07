"use client";
import { useState } from "react";
import { pixel, track } from "@/lib/client/track";

export default function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", phone: "", subject: "", message: "", website: "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }).then((r) => r.json()).catch(() => null);
    setBusy(false);
    if (r?.ok) {
      setMsg({ ok: true, text: r.message });
      pixel("Lead", { content_name: "contact_form" }); pixel("Contact", { method: "form" });
      setF({ name: "", email: "", phone: "", subject: "", message: "", website: "" });
    } else setMsg({ ok: false, text: r?.error || "Could not send message" });
  };

  return (
    <form onSubmit={submit} className="card space-y-3 p-6">
      <h2 className="text-xl font-bold">Send us a message</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="cn">Name *</label><input id="cn" className="input" required value={f.name} onChange={set("name")} maxLength={80} /></div>
        <div><label className="label" htmlFor="cp">Phone</label><input id="cp" className="input" value={f.phone} onChange={set("phone")} inputMode="tel" /></div>
      </div>
      <div><label className="label" htmlFor="ce">Email</label><input id="ce" type="email" className="input" value={f.email} onChange={set("email")} /></div>
      <div><label className="label" htmlFor="cs">Subject</label><input id="cs" className="input" value={f.subject} onChange={set("subject")} maxLength={120} /></div>
      <div><label className="label" htmlFor="cm">Message *</label><textarea id="cm" className="input min-h-32" required minLength={5} value={f.message} onChange={set("message")} maxLength={3000} /></div>
      <input tabIndex={-1} autoComplete="off" className="hidden" aria-hidden name="website" value={f.website} onChange={set("website")} />
      <button className="btn-primary" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>}
    </form>
  );
}
