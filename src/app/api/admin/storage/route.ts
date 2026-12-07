import mongoose from "mongoose";
import { adminRoute, ok } from "@/lib/api";
import { cld, cloudinaryConfigured } from "@/lib/cloudinary";
import { MediaLibrary } from "@/models";

const MB = 1024 * 1024;

/** Real usage numbers only. Anything the provider doesn't report is returned as null – never invented. */
export const GET = adminRoute("manager", async () => {
  /* ---------- MongoDB ---------- */
  const db = mongoose.connection.db!;
  let mongo: any = { status: "unavailable" };
  try {
    const stats: any = await db.command({ dbStats: 1, scale: 1 });
    const cols = await db.listCollections().toArray();
    const collections = await Promise.all(
      cols.map(async (c) => {
        let size: number | null = null, storage: number | null = null, idx: number | null = null, count = 0;
        try {
          const s: any = await db.command({ collStats: c.name });
          size = s.size; storage = s.storageSize; idx = s.totalIndexSize; count = s.count;
        } catch {
          count = await db.collection(c.name).estimatedDocumentCount();
        }
        return { name: c.name, documents: count, dataSize: size, storageSize: storage, indexSize: idx };
      })
    );
    collections.sort((a, b) => (b.storageSize ?? 0) - (a.storageSize ?? 0));
    const limitMb = Number(process.env.ATLAS_STORAGE_LIMIT_MB) || null;
    const used = (stats.storageSize ?? 0) + (stats.indexSize ?? 0);
    mongo = {
      status: "connected",
      dataSize: stats.dataSize, storageSize: stats.storageSize, indexSize: stats.indexSize, objects: stats.objects, collectionsCount: stats.collections,
      usedBytes: used, limitBytes: limitMb ? limitMb * MB : null, percent: limitMb ? Math.round((used / (limitMb * MB)) * 1000) / 10 : null,
      limitSource: limitMb ? "ATLAS_STORAGE_LIMIT_MB env var (set it to your cluster tier's limit)" : "not configured",
      collections,
    };
  } catch (e: any) {
    mongo = { status: "error", message: String(e?.message ?? e).slice(0, 200) };
  }

  /* ---------- Cloudinary ---------- */
  let cloud: any = { configured: false };
  if (cloudinaryConfigured()) {
    try {
      const c = cld();
      const [usage, img, vid, raw] = await Promise.all([
        c.api.usage() as Promise<any>,
        c.search.expression("resource_type:image").max_results(1).execute().catch(() => null) as Promise<any>,
        c.search.expression("resource_type:video").max_results(1).execute().catch(() => null) as Promise<any>,
        c.search.expression("resource_type:raw").max_results(1).execute().catch(() => null) as Promise<any>,
      ]);
      const storageUsed = usage?.storage?.usage ?? null;
      const storageLimit = usage?.storage?.limit ?? null;
      cloud = {
        configured: true, plan: usage?.plan ?? null,
        storageUsedBytes: storageUsed, storageLimitBytes: storageLimit,
        percent: storageUsed != null && storageLimit ? Math.round((storageUsed / storageLimit) * 1000) / 10 : usage?.storage?.used_percent ?? null,
        credits: usage?.credits ?? null,
        images: img?.total_count ?? null, videos: vid?.total_count ?? null, files: raw?.total_count ?? null,
        resourcesTotal: usage?.resources ?? null,
        bandwidthUsedBytes: usage?.bandwidth?.usage ?? null,
      };
    } catch (e: any) {
      cloud = { configured: true, error: String(e?.error?.message ?? e?.message ?? e).slice(0, 200) };
    }
  }
  const recent = await MediaLibrary.find().sort({ createdAt: -1 }).limit(12).lean();

  /* ---------- Warnings (only from real numbers) ---------- */
  const warnings: string[] = [];
  if (typeof mongo.percent === "number" && mongo.percent >= 80) warnings.push(`MongoDB storage is ${mongo.percent}% of your configured limit.`);
  if (typeof cloud.percent === "number" && cloud.percent >= 80) warnings.push(`Cloudinary storage is ${cloud.percent}% of the plan limit.`);

  return ok({ mongo, cloud, recent: JSON.parse(JSON.stringify(recent)), warnings });
});
