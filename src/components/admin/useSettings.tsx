"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/admin";
import { useToast } from "./ui";

/** Loads the settings singleton, exposes a deep setter and a save() that PUTs only what the page owns. */
export function useSettings(keys: string[]) {
  const [s, setS] = useState<any>(null);
  const [rzp, setRzp] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast, node } = useToast();
  useEffect(() => { api<any>("/api/admin/settings").then((r) => { if (r.ok) { setS(r.settings); setRzp(r.razorpayConfigured); } else toast(false, r.error || "Failed to load"); }); // eslint-disable-next-line
  }, []);

  const set = (path: string, value: any) =>
    setS((prev: any) => {
      const next = structuredClone(prev);
      const parts = path.split(".");
      let o = next;
      for (let i = 0; i < parts.length - 1; i++) { o[parts[i]] ??= {}; o = o[parts[i]]; }
      o[parts[parts.length - 1]] = value;
      return next;
    });

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault(); setBusy(true);
    const body: any = {}; keys.forEach((k) => (body[k] = s[k]));
    const r = await api<any>("/api/admin/settings", { method: "PUT", body });
    setBusy(false);
    if (r.ok) { setS(r.settings); toast(true, "Saved"); } else toast(false, r.error || "Only the owner can change settings");
  };
  return { s, set, save, busy, rzp, node };
}
