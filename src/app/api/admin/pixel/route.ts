import { z } from "zod";
import { adminRoute, json, ok, fail } from "@/lib/api";
import { PixelSettings } from "@/models";
import { getPixelSettings } from "@/lib/settings";

const schema = z.object({
  pixelId: z.string().trim().regex(/^\d{8,20}$/, "Pixel ID must be 8–20 digits").or(z.literal("")),
  enabled: z.boolean(),
  requireConsent: z.boolean(),
  capiEnabled: z.boolean().optional(),
  testEventCode: z.string().trim().max(40).optional(),
});

export const GET = adminRoute("manager", async () => {
  const p = await getPixelSettings();
  return ok({ pixel: p, capiTokenConfigured: !!process.env.META_CAPI_ACCESS_TOKEN });
});

export const PUT = adminRoute("owner", async (req) => {
  const b = schema.parse(await json(req));
  if (b.enabled && !b.pixelId) return fail("Enter a Pixel ID before enabling");
  await PixelSettings.updateOne({ key: "main" }, { $set: { ...b } }, { upsert: true });
  return ok({ pixel: await getPixelSettings() });
});

/**
 * Server-side integration test.
 *  - Always validates the ID format.
 *  - If META_CAPI_ACCESS_TOKEN is set it sends a real test event to Meta Graph API and reports Meta's actual response.
 * Browser-side check (is fbq loaded & firing?) is done by the "Test in browser" button on the page.
 */
export const POST = adminRoute("owner", async () => {
  const p = await getPixelSettings();
  let result = "";
  if (!/^\d{8,20}$/.test(p.pixelId || "")) result = "FAILED: no valid Pixel ID saved";
  else if (!process.env.META_CAPI_ACCESS_TOKEN) result = "Pixel ID format OK. Server-side check skipped (no META_CAPI_ACCESS_TOKEN). Use the browser test and Meta Events Manager → Test Events.";
  else {
    try {
      const res = await fetch(`https://graph.facebook.com/v19.0/${p.pixelId}/events?access_token=${encodeURIComponent(process.env.META_CAPI_ACCESS_TOKEN)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: [{ event_name: "PageView", event_time: Math.floor(Date.now() / 1000), action_source: "website", event_source_url: process.env.NEXT_PUBLIC_SITE_URL, user_data: { client_user_agent: "integration-test" } }], ...(p.testEventCode ? { test_event_code: p.testEventCode } : {}) }),
      });
      const body: any = await res.json().catch(() => ({}));
      result = res.ok ? `OK: Meta accepted the test event (events_received=${body.events_received ?? "?"})` : `FAILED: Meta responded ${res.status} – ${body?.error?.message ?? "unknown error"}`;
    } catch {
      result = "FAILED: could not reach Meta Graph API";
    }
  }
  await PixelSettings.updateOne({ key: "main" }, { $set: { lastTestAt: new Date(), lastTestResult: result } });
  return ok({ result, pixel: await getPixelSettings() });
});
