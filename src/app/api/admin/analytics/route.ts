import { adminRoute, ok } from "@/lib/api";
import { demoScope } from "@/lib/scope";
import { resolveRange } from "@/lib/dates";
import { analyticsBundle, revenueSummary } from "@/lib/metrics";

export const GET = adminRoute("manager", async (req) => {
  const sp = req.nextUrl.searchParams;
  const { filter } = await demoScope();
  const range = resolveRange(sp.get("range") || "30d", sp.get("from"), sp.get("to"));
  const [bundle, summary] = await Promise.all([analyticsBundle(range, filter), revenueSummary(range, filter)]);
  return ok({ ...bundle, summary, bucket: range.bucket, range: { from: range.from, to: range.to } });
});
