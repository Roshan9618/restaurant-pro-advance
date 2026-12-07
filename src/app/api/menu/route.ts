import { publicRoute, ok, escapeRegex } from "@/lib/api";
import { MenuCategory, MenuItem } from "@/models";
import { demoScope } from "@/lib/scope";

export const GET = publicRoute({ name: "menu", limit: 120 }, async (req) => {
  const sp = req.nextUrl.searchParams;
  const { filter } = await demoScope();
  const q: any = { ...filter };
  const cat = sp.get("category");
  if (cat) {
    const c = await MenuCategory.findOne({ slug: cat }).lean();
    q.category = c?._id ?? null;
  }
  const veg = sp.get("veg");
  if (veg === "veg") q.isVeg = true;
  if (veg === "nonveg") q.isVeg = false;
  if (sp.get("featured") === "1") q.featured = true;
  if (sp.get("popular") === "1") q.popular = true;
  if (sp.get("new") === "1") q.isNewArrival = true;
  const min = Number(sp.get("min")), max = Number(sp.get("max"));
  if (min || max) q.basePrice = { ...(min ? { $gte: min } : {}), ...(max ? { $lte: max } : {}) };
  const search = sp.get("q")?.trim().slice(0, 60);
  if (search) q.$or = [{ name: new RegExp(escapeRegex(search), "i") }, { description: new RegExp(escapeRegex(search), "i") }, { tags: new RegExp(escapeRegex(search), "i") }];

  const sort = sp.get("sort");
  const sortObj: any = sort === "price_asc" ? { basePrice: 1 } : sort === "price_desc" ? { basePrice: -1 } : { popular: -1, featured: -1, name: 1 };
  const [items, categories] = await Promise.all([
    MenuItem.find(q).sort(sortObj).limit(300).populate("addons", "name price isVeg available").populate("category", "name slug").lean(),
    MenuCategory.find({ ...filter, active: true }).sort({ sortOrder: 1 }).lean(),
  ]);
  return ok({ items: JSON.parse(JSON.stringify(items)), categories: JSON.parse(JSON.stringify(categories)) });
});
