import { adminRoute, json, ok, fail } from "@/lib/api";
import { RESOURCES } from "../../_resources";
import { MenuItem } from "@/models";
import { cld, cloudinaryConfigured } from "@/lib/cloudinary";

type P = { resource: string; id: string };
const validId = (id: string) => /^[a-f\d]{24}$/i.test(id);

export const GET = adminRoute<P>("staff", async (_req, { params }) => {
  const cfg = RESOURCES[params.resource];
  if (!cfg || !validId(params.id)) return fail("Not found", 404);
  const doc = await cfg.model.findById(params.id).lean();
  return doc ? ok({ row: JSON.parse(JSON.stringify(doc)) }) : fail("Not found", 404);
});

export const PUT = adminRoute<P>("manager", async (req, { params }) => {
  const cfg = RESOURCES[params.resource];
  if (!cfg || !validId(params.id)) return fail("Not found", 404);
  const body = await json(req);
  const data: any = {};
  for (const f of cfg.fields) if (body[f] !== undefined) data[f] = body[f];
  const doc = await cfg.model.findByIdAndUpdate(params.id, { $set: data }, { new: true, runValidators: true }).lean();
  return doc ? ok({ row: JSON.parse(JSON.stringify(doc)) }) : fail("Not found", 404);
});

export const DELETE = adminRoute<P>("manager", async (_req, { params }) => {
  const cfg = RESOURCES[params.resource];
  if (!cfg || !validId(params.id)) return fail("Not found", 404);
  if (params.resource === "categories" && (await MenuItem.exists({ category: params.id }))) return fail("Move or delete the dishes in this category first", 409);
  const doc: any = await cfg.model.findByIdAndDelete(params.id).lean();
  if (!doc) return fail("Not found", 404);
  if (params.resource === "items" && doc.imagePublicId && cloudinaryConfigured()) cld().uploader.destroy(doc.imagePublicId).catch(() => {});
  return ok({});
});
