"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";

function Form() {
  const sp = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/admin/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) }).then((r) => r.json()).catch(() => null);
    if (r?.ok) {
      const next = sp.get("next");
      window.location.href = next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";
    } else { setBusy(false); setErr(r?.error || "Login failed"); }
  };
  return (
    <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-7">
      <div className="text-center"><Lock className="mx-auto h-8 w-8 text-brand-500" /><h1 className="mt-2 text-2xl font-bold">Admin sign in</h1></div>
      <div><label className="label" htmlFor="ae">Email</label><input id="ae" type="email" className="input" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <div><label className="label" htmlFor="ap">Password</label><input id="ap" type="password" className="input" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      {err && <p className="text-sm text-red-600" role="alert">{err}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

export default function AdminLogin() {
  return <div className="flex min-h-screen items-center justify-center p-4"><Suspense><Form /></Suspense></div>;
}
