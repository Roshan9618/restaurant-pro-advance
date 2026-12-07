import { publicRoute, json, ok } from "@/lib/api";
import { trackEventSchema } from "@/lib/validators";
import { AnalyticsEvent, VisitorSession, MenuItem } from "@/models";
import { isDemoMode } from "@/lib/settings";

function deviceOf(ua: string) {
  if (/ipad|tablet/i.test(ua)) return "tablet" as const;
  if (/mobi|android|iphone/i.test(ua)) return "mobile" as const;
  return ua ? ("desktop" as const) : ("unknown" as const);
}
function browserOf(ua: string) {
  if (/edg\//i.test(ua)) return "Edge";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/safari/i.test(ua)) return "Safari";
  return "Other";
}

/**
 * First-party, privacy-conscious analytics. No IP address is read or stored; visitors are identified
 * only by a random id generated in the browser. Only the referrer HOST and UTM params are kept.
 */
export const POST = publicRoute({ name: "track", limit: 240, windowSec: 60 }, async (req) => {
  const b = trackEventSchema.parse(await json(req));
  const ua = req.headers.get("user-agent") || "";
  if (/bot|crawl|spider|headless|lighthouse/i.test(ua)) return ok({ skipped: true });
  const demo = await isDemoMode();

  let referrerHost: string | undefined;
  try { referrerHost = b.referrer ? new URL(b.referrer).host : undefined; } catch {}
  const ownHost = req.headers.get("host");
  if (referrerHost === ownHost) referrerHost = undefined;
  const source = b.utm?.source || (referrerHost ? referrerHost.replace(/^www\./, "") : "direct");

  const now = new Date();
  await VisitorSession.updateOne(
    { sessionId: b.sessionId },
    {
      $setOnInsert: { visitorId: b.visitorId, device: deviceOf(ua), browser: browserOf(ua), source, medium: b.utm?.medium, campaign: b.utm?.campaign, referrerHost, landingPath: b.path, firstSeenAt: now, isDemo: demo },
      $set: { lastSeenAt: now },
      ...(b.type === "page_view" ? { $inc: { pageViews: 1 } } : {}),
    },
    { upsert: true }
  );
  await AnalyticsEvent.create({ type: b.type, visitorId: b.visitorId, sessionId: b.sessionId, path: b.path, refId: b.refId, value: b.value, isDemo: demo });
  if (b.type === "item_view" && b.refId && /^[a-f\d]{24}$/i.test(b.refId)) await MenuItem.updateOne({ _id: b.refId }, { $inc: { views: 1 } });
  return ok({});
});
