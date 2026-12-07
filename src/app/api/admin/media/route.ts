import { z } from "zod";
import { adminRoute, json, ok, fail } from "@/lib/api";
import { MediaLibrary } from "@/models";
import { cld, cloudinaryConfigured, folder } from "@/lib/cloudinary";

export const GET = adminRoute("staff", async (req) => {
  const sp = req.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = 24;
  const q: any = {};
  if (sp.get("type")) q.resourceType = sp.get("type");
  if (sp.get("tag")) q.tag = sp.get("tag");
  const [rows, total] = await Promise.all([MediaLibrary.find(q).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), MediaLibrary.countDocuments(q)]);
  return ok({ rows: JSON.parse(JSON.stringify(rows)), total, page, pages: Math.ceil(total / limit) });
});

const reg = z.object({ publicId: z.string().min(3).max(200), resourceType: z.enum(["image", "video", "raw"]), tag: z.string().max(30).optional() });

/** Register an asset that the browser just uploaded. We re-read it from Cloudinary so metadata can't be spoofed. */
export const POST = adminRoute("manager", async (req, _c, admin) => {
  if (!cloudinaryConfigured()) return fail("Cloudinary is not configured", 503);
  const b = reg.parse(await json(req));
  if (!b.publicId.startsWith(`${folder()}/`)) return fail("Asset is outside the configured folder", 400);
  const r: any = await cld().api.resource(b.publicId, { resource_type: b.resourceType });
  const doc = await MediaLibrary.findOneAndUpdate(
    { publicId: r.public_id },
    { publicId: r.public_id, url: r.secure_url, resourceType: r.resource_type, format: r.format, bytes: r.bytes, width: r.width, height: r.height, folder: r.folder ?? folder(), tag: b.tag, uploadedBy: admin.name },
    { upsert: true, new: true }
  );
  return ok({ media: JSON.parse(JSON.stringify(doc)) });
});

export const DELETE = adminRoute("manager", async (req) => {
  const id = req.nextUrl.searchParams.get("id");
  const m = id ? await MediaLibrary.findById(id) : null;
  if (!m) return fail("Not found", 404);
  if (cloudinaryConfigured()) await cld().uploader.destroy(m.publicId, { resource_type: m.resourceType as any }).catch(() => {});
  await m.deleteOne();
  return ok({});
});
