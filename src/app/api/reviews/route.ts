import { publicRoute, json, ok } from "@/lib/api";
import { reviewSchema } from "@/lib/validators";
import { Review } from "@/models";
import { demoScope } from "@/lib/scope";
import { getCustomerSession } from "@/lib/auth";
import { notifyAdmin } from "@/lib/notify";

export const GET = publicRoute({ name: "reviews-get", limit: 60 }, async () => {
  const { filter } = await demoScope();
  const reviews = await Review.find({ ...filter, approved: true }).sort({ createdAt: -1 }).limit(50).select("name rating comment createdAt").lean();
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  return ok({ reviews: JSON.parse(JSON.stringify(reviews)), average: Math.round(avg * 10) / 10, count: reviews.length });
});

export const POST = publicRoute({ name: "reviews-post", limit: 3, windowSec: 3600 }, async (req) => {
  const b = reviewSchema.parse(await json(req));
  if (b.website) return ok({});
  const { demo } = await demoScope();
  const session = await getCustomerSession(req);
  const r = await Review.create({ name: b.name, rating: b.rating, comment: b.comment, customer: session?.sub, approved: false, isDemo: demo });
  await notifyAdmin({ type: "review", title: "New review awaiting approval", body: `${b.rating}★ from ${b.name}`, link: "/admin/reviews", refId: String(r._id), isDemo: demo });
  return ok({ message: "Thanks! Your review will appear after approval." });
});
