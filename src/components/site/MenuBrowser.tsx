"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { MenuCard, MenuItemDTO } from "./MenuCard";
import { pixel, track } from "@/lib/client/track";
import { useCart } from "@/components/cart";

type Cat = { _id: string; name: string; slug: string };

export default function MenuBrowser({ initialCategory }: { initialCategory?: string }) {
  const [items, setItems] = useState<MenuItemDTO[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState(initialCategory ?? "");
  const [veg, setVeg] = useState("");
  const [tag, setTag] = useState("");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const { currency } = useCart();
  const searchTimer = useRef<ReturnType<typeof setTimeout>>();

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams();
    if (q) p.set("q", q); if (cat) p.set("category", cat); if (veg) p.set("veg", veg);
    if (tag) p.set(tag, "1"); if (min) p.set("min", min); if (max) p.set("max", max); if (sort) p.set("sort", sort);
    const r = await fetch(`/api/menu?${p}`).then((r) => r.json()).catch(() => null);
    if (r?.ok) { setItems(r.items); setCats(r.categories); }
    setLoading(false);
  }, [q, cat, veg, tag, min, max, sort]);

  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);
  useEffect(() => {
    if (!q) return;
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { track("search"); pixel("Search", { search_string: q }); }, 900);
    return () => clearTimeout(searchTimer.current);
  }, [q]);

  const chip = (active: boolean) => `whitespace-nowrap rounded-full border px-4 py-1.5 text-sm transition ${active ? "border-brand-500 bg-brand-500 text-white" : "border-[rgb(var(--line))] hover:bg-brand-50"}`;

  return (
    <div>
      <div className="sticky top-16 z-30 -mx-4 border-b border-[rgb(var(--line))] bg-[rgb(var(--bg))]/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 muted" />
            <input className="input pl-10" placeholder="Search dishes, e.g. paneer, biryani…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search menu" />
          </div>
          <button className="btn-ghost" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}><SlidersHorizontal className="h-4 w-4" /> Filters</button>
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Categories">
          <button className={chip(!cat)} onClick={() => setCat("")}>All</button>
          {cats.map((c) => <button key={c._id} className={chip(cat === c.slug)} onClick={() => setCat(c.slug)}>{c.name}</button>)}
        </div>
        {showFilters && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div><label className="label">Diet</label><select className="input" value={veg} onChange={(e) => setVeg(e.target.value)}><option value="">All</option><option value="veg">Vegetarian</option><option value="nonveg">Non-vegetarian</option></select></div>
            <div><label className="label">Collection</label><select className="input" value={tag} onChange={(e) => setTag(e.target.value)}><option value="">Everything</option><option value="featured">Featured</option><option value="popular">Popular</option><option value="new">New arrivals</option></select></div>
            <div><label className="label">Min price ({currency})</label><input type="number" min={0} className="input" value={min} onChange={(e) => setMin(e.target.value)} /></div>
            <div><label className="label">Max price ({currency})</label><input type="number" min={0} className="input" value={max} onChange={(e) => setMax(e.target.value)} /></div>
            <div><label className="label">Sort</label><select className="input" value={sort} onChange={(e) => setSort(e.target.value)}><option value="">Recommended</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select></div>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {loading && !items.length ? Array.from({ length: 8 }).map((_, i) => <div key={i} className="card h-72 animate-pulse" />) : items.map((i) => <MenuCard key={i._id} item={i} symbol={currency} />)}
      </div>
      {!loading && !items.length && <p className="muted py-16 text-center">No dishes match your filters.</p>}
    </div>
  );
}
