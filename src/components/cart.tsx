"use client";
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { pixel, track } from "@/lib/client/track";

export type CartLine = {
  key: string;
  itemId: string;
  name: string;
  imageUrl?: string;
  isVeg: boolean;
  unitPrice: number; // display only – server re-prices
  quantity: number;
  portion?: string;
  addonIds: string[];
  addonNames: string[];
  customizations: { name: string; choice: string }[];
};

type Ctx = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (l: Omit<CartLine, "key">) => void;
  setQty: (key: string, q: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  currency: string;
};
const C = createContext<Ctx | null>(null);
export const useCart = () => { const c = useContext(C); if (!c) throw new Error("CartProvider missing"); return c; };

const KEY = "rp_cart_v1";
const keyOf = (l: Omit<CartLine, "key">) => [l.itemId, l.portion ?? "", [...l.addonIds].sort().join(","), l.customizations.map((c) => `${c.name}:${c.choice}`).sort().join("|")].join("#");

export function CartProvider({ children, currency = "INR", symbol = "₹" }: { children: React.ReactNode; currency?: string; symbol?: string }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setLines(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch {} }, [lines, ready]);

  const add = useCallback((l: Omit<CartLine, "key">) => {
    const key = keyOf(l);
    setLines((prev) => {
      const ex = prev.find((p) => p.key === key);
      return ex ? prev.map((p) => (p.key === key ? { ...p, quantity: Math.min(50, p.quantity + l.quantity) } : p)) : [...prev, { ...l, key }];
    });
    track("add_to_cart", { refId: l.itemId, value: l.unitPrice * l.quantity });
    pixel("AddToCart", { content_ids: [l.itemId], content_name: l.name, content_type: "product", value: l.unitPrice * l.quantity, currency });
  }, [currency]);

  const value = useMemo<Ctx>(() => ({
    lines,
    count: lines.reduce((a, l) => a + l.quantity, 0),
    subtotal: lines.reduce((a, l) => a + l.unitPrice * l.quantity, 0),
    add,
    setQty: (key, q) => setLines((p) => (q <= 0 ? p.filter((l) => l.key !== key) : p.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, q) } : l)))),
    remove: (key) => setLines((p) => p.filter((l) => l.key !== key)),
    clear: () => setLines([]),
    currency: symbol,
  }), [lines, add, symbol]);

  return <C.Provider value={value}>{children}</C.Provider>;
}
