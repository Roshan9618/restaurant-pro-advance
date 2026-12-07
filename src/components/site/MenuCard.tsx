"use client";
import { useEffect, useMemo, useState } from "react";
import { Flame, Minus, Plus, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import FoodImage from "./FoodImage";
import { useCart } from "@/components/cart";
import { money } from "@/lib/utils";
import { pixel, track } from "@/lib/client/track";

export type MenuItemDTO = {
  _id: string; name: string; description?: string; imageUrl?: string; isVeg: boolean; basePrice: number;
  portions?: { name: string; price: number }[]; addons?: { _id: string; name: string; price: number; available: boolean }[];
  customizations?: { name: string; options: string[] }[]; available: boolean; featured?: boolean; popular?: boolean; isNewArrival?: boolean; spiceLevel?: number;
  category?: { name: string; slug: string };
};

const VegMark = ({ veg }: { veg: boolean }) => (
  <span className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border-2 ${veg ? "border-green-600" : "border-red-600"}`} title={veg ? "Vegetarian" : "Non-vegetarian"}>
    <span className={`h-2 w-2 rounded-full ${veg ? "bg-green-600" : "bg-red-600"}`} />
  </span>
);

export function MenuCard({ item, symbol = "₹", index = 0 }: { item: MenuItemDTO; symbol?: string; index?: number }) {
  const [open, setOpen] = useState(false);
  const from = item.portions?.length ? Math.min(...item.portions.map((p) => p.price)) : item.basePrice;
  const openItem = () => {
    setOpen(true);
    track("item_view", { refId: item._id });
    pixel("ViewContent", { content_ids: [item._id], content_name: item.name, content_type: "product", value: from, currency: "INR" });
  };
  return (
    <>
      <motion.article initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.55, delay: (index % 4) * 0.08, ease: [0.22, 1, 0.36, 1] }} className={`group card card-lift overflow-hidden ${!item.available ? "opacity-60" : ""}`}>
        <button onClick={openItem} className="block w-full text-left" aria-label={`View ${item.name}`}>
          <div className="relative">
            <FoodImage src={item.imageUrl} alt={item.name} className="aspect-[4/3] w-full" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent opacity-0 transition group-hover:opacity-100" />
            <div className="absolute left-3 top-3 flex gap-1.5">
              {item.isNewArrival && <span className="badge bg-blue-600 text-white">New</span>}
              {item.popular && <span className="badge bg-amber-500 text-white">Popular</span>}
              {item.featured && !item.popular && <span className="badge bg-brand-500 text-white">Chef's pick</span>}
            </div>
            {!item.available && <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white">Currently unavailable</div>}
          </div>
          <div className="p-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold leading-snug"><VegMark veg={item.isVeg} /> <span className="ml-1">{item.name}</span></h3>
            </div>
            <p className="muted mt-1 line-clamp-2 text-sm">{item.description}</p>
            <div className="mt-3 flex items-center justify-between">
              <span className="font-bold">{item.portions?.length ? "from " : ""}{money(from, symbol)}</span>
              <span className="btn-primary btn-sm">{item.available ? "Add" : "Sold out"}</span>
            </div>
          </div>
        </button>
      </motion.article>
      <AnimatePresence>{open && <ItemModal item={item} symbol={symbol} onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}

function ItemModal({ item, symbol, onClose }: { item: MenuItemDTO; symbol: string; onClose: () => void }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [portion, setPortion] = useState(item.portions?.[0]?.name);
  const [addons, setAddons] = useState<string[]>([]);
  const [custom, setCustom] = useState<Record<string, string>>(() => Object.fromEntries((item.customizations ?? []).map((c) => [c.name, c.options[0]])));

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose]);

  const avail = (item.addons ?? []).filter((a) => a.available);
  const unit = useMemo(() => {
    const base = item.portions?.length ? item.portions.find((p) => p.name === portion)?.price ?? item.basePrice : item.basePrice;
    return base + avail.filter((a) => addons.includes(a._id)).reduce((s, a) => s + a.price, 0);
  }, [item, portion, addons, avail]);

  const submit = () => {
    add({
      itemId: item._id, name: item.name, imageUrl: item.imageUrl, isVeg: item.isVeg, unitPrice: unit, quantity: qty, portion,
      addonIds: addons, addonNames: avail.filter((a) => addons.includes(a._id)).map((a) => a.name),
      customizations: Object.entries(custom).map(([name, choice]) => ({ name, choice })),
    });
    onClose();
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <motion.div initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} role="dialog" aria-modal="true" aria-label={item.name} className="card max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-b-none sm:rounded-b-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="relative">
          <FoodImage src={item.imageUrl} alt={item.name} className="aspect-[16/10] w-full" priority />
          <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-5 p-5">
          <div>
            <h2 className="h-display text-2xl font-bold"><VegMark veg={item.isVeg} /> {item.name}</h2>
            <p className="muted mt-1 text-sm">{item.description}</p>
            {!!item.spiceLevel && <p className="mt-2 flex items-center gap-1 text-xs text-red-600">{Array.from({ length: item.spiceLevel }).map((_, i) => <Flame key={i} className="h-3.5 w-3.5" />)} Spice level {item.spiceLevel}/3</p>}
          </div>
          {!!item.portions?.length && (
            <fieldset><legend className="label">Portion size</legend>
              <div className="flex flex-wrap gap-2">{item.portions.map((p) => (
                <button key={p.name} type="button" onClick={() => setPortion(p.name)} className={`rounded-full border px-4 py-1.5 text-sm ${portion === p.name ? "border-brand-500 bg-brand-50 font-semibold text-brand-600" : "border-[rgb(var(--line))]"}`}>{p.name} · {money(p.price, symbol)}</button>
              ))}</div></fieldset>
          )}
          {item.customizations?.map((c) => (
            <fieldset key={c.name}><legend className="label">{c.name}</legend>
              <div className="flex flex-wrap gap-2">{c.options.map((o) => (
                <button key={o} type="button" onClick={() => setCustom({ ...custom, [c.name]: o })} className={`rounded-full border px-4 py-1.5 text-sm ${custom[c.name] === o ? "border-brand-500 bg-brand-50 font-semibold text-brand-600" : "border-[rgb(var(--line))]"}`}>{o}</button>
              ))}</div></fieldset>
          ))}
          {!!avail.length && (
            <fieldset><legend className="label">Add-ons</legend>
              <div className="space-y-2">{avail.map((a) => (
                <label key={a._id} className="flex cursor-pointer items-center justify-between rounded-xl border border-[rgb(var(--line))] px-3 py-2 text-sm">
                  <span className="flex items-center gap-2"><input type="checkbox" className="accent-[rgb(var(--brand-500))]" checked={addons.includes(a._id)} onChange={(e) => setAddons(e.target.checked ? [...addons, a._id] : addons.filter((x) => x !== a._id))} />{a.name}</span>
                  <span className="muted">+{money(a.price, symbol)}</span>
                </label>
              ))}</div></fieldset>
          )}
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-full border border-[rgb(var(--line))]">
              <button className="p-2.5" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease"><Minus className="h-4 w-4" /></button>
              <span className="w-8 text-center font-semibold">{qty}</span>
              <button className="p-2.5" onClick={() => setQty(Math.min(50, qty + 1))} aria-label="Increase"><Plus className="h-4 w-4" /></button>
            </div>
            <button disabled={!item.available} onClick={submit} className="btn-primary flex-1">Add to cart · {money(unit * qty, symbol)}</button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
