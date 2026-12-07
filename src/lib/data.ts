import { connectDB } from "./db";
import { Coupon, MediaLibrary, MenuCategory, MenuItem, Review } from "@/models";
import { demoScope } from "./scope";

// Mongo documents -> plain JSON (safe to pass from server to client components). Typed any on purpose.
const plain = (x: unknown): any => JSON.parse(JSON.stringify(x));

const itemQuery = (filter: object, extra: object = {}) =>
  MenuItem.find({ ...filter, available: true, ...extra }).populate("addons", "name price isVeg available").populate("category", "name slug").lean();

export async function getHomeData() {
  await connectDB();
  const { filter } = await demoScope();
  const [categories, featured, popular, offers, reviews, dishCount, ratingAgg] = await Promise.all([
    MenuCategory.find({ ...filter, active: true }).sort({ sortOrder: 1 }).lean(),
    itemQuery(filter, { featured: true }).limit(8),
    itemQuery(filter, { popular: true }).limit(8),
    Coupon.find({ ...filter, active: true, showOnSite: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] }).sort({ createdAt: -1 }).limit(4).lean(),
    Review.find({ ...filter, approved: true }).sort({ createdAt: -1 }).limit(9).lean(),
    MenuItem.countDocuments({ ...filter, available: true }),
    Review.aggregate([{ $match: { ...filter, approved: true } }, { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } }]),
  ]);
  return plain({ categories, featured, popular, offers, reviews, dishCount, rating: ratingAgg[0] ? { avg: Math.round(ratingAgg[0].avg * 10) / 10, count: ratingAgg[0].n } : null });
}

export async function getOffers() {
  await connectDB();
  const { filter } = await demoScope();
  const now = new Date();
  const list = await Coupon.find({ ...filter, active: true, showOnSite: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }], $and: [{ $or: [{ startsAt: null }, { startsAt: { $lte: now } }] }] }).sort({ createdAt: -1 }).lean();
  return plain(list.filter((c) => !c.usageLimit || c.usedCount < c.usageLimit));
}

export async function getGallery() {
  await connectDB();
  const list = await MediaLibrary.find({ tag: /^gallery:/, resourceType: "image" }).sort({ createdAt: -1 }).limit(120).lean();
  return plain(list);
}
