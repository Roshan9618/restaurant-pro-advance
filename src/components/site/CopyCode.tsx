"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CopyCode({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  return (
    <button onClick={async () => { try { await navigator.clipboard.writeText(code); setDone(true); setTimeout(() => setDone(false), 1500); } catch {} }} className="mt-4 inline-flex items-center gap-2 rounded-lg border-2 border-dashed border-brand-500 px-4 py-2 font-mono text-sm font-bold tracking-widest text-brand-600">
      {code} {done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
    </button>
  );
}
