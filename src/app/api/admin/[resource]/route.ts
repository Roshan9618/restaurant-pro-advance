import { adminRoute, json, ok, fail, escapeRegex } from "@/lib/api";
import { RESOURCES } from "../_resources";
import { demoScope } from "@/lib/scope";
import { slugify } from "@/lib/utils";

type P = { resource: string };

export const GET = adminRoute<P>("staff", async (req, { params }) => {
  const cfg = RESOURCES[params.resource];
  if (!cfg) return fail("Unknown resource", 404);
  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 20));
  const { filter } = await demoScope();
  const q: any = { ...filter };
  const search = sp.get("q")?.trim();
  if (search) q.$or = cfg.searchFields.map((f) => ({ [f]: new RegExp(escapeRegex(search), "i") }));
  for (const [k, v] of sp.entries()) if (k.startsWith("f_") && v) q[k.slice(2)] = v === "true" ? true : v === "false" ? false : v;

  let query = cfg.model.find(q).sort(cfg.sort).skip((page - 1) * limit).limit(limit);
  if (cfg.populate) query = query.populate(cfg.populate);
  const [rows, total] = await Promise.all([query.lean(), cfg.model.countDocuments(q)]);
  return ok({ rows: JSON.parse(JSON.stringify(rows)), total, page, pages: Math.ceil(total / limit) });
});

export const POST = adminRoute<P>("manager", async (req, { params }) => {
  const cfg = RESOURCES[params.resource];
  if (!cfg || cfg.noCreate) return fail("Unknown resource", 404);
  const body = await json(req);
  const data: any = {};
  for (const f of cfg.fields) if (body[f] !== undefined) data[f] = body[f];
  if (cfg.slugFrom) {
    const base = slugify(String(data[cfg.slugFrom] ?? ""));
    if (!base) return fail("Name is required");
    let slug = base, n = 1;
    while (await cfg.model.exists({ slug })) slug = `${base}-${++n}`;
    data.slug = slug;
  }
  data.isDemo = (await demoScope()).demo;
  const doc = await cfg.model.create(data);
  return ok({ row: JSON.parse(JSON.stringify(doc)) });
});
