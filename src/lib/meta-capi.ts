import crypto from "crypto";
import { getPixelSettings } from "./settings";

const sha = (v?: string | null) => (v ? crypto.createHash("sha256").update(v.trim().toLowerCase()).digest("hex") : undefined);

/**
 * Optional server-side Meta Conversions API. Runs only when:
 *  - META_CAPI_ACCESS_TOKEN is set (server env, never exposed to the browser)
 *  - Pixel is enabled with an ID and CAPI is switched on in /admin/pixel
 * `eventId` must match the browser event's eventID so Meta de-duplicates.
 */
export async function sendCapiPurchase(opts: { eventId: string; value: number; currency: string; email?: string | null; phone?: string | null; sourceUrl?: string }) {
  const token = process.env.META_CAPI_ACCESS_TOKEN;
  const p = await getPixelSettings();
  if (!token || !p.enabled || !p.pixelId || !p.capiEnabled) return { sent: false };
  try {
    const body: any = {
      data: [
        {
          event_name: "Purchase",
          event_time: Math.floor(Date.now() / 1000),
          event_id: opts.eventId,
          action_source: "website",
          event_source_url: opts.sourceUrl,
          user_data: { em: sha(opts.email) ? [sha(opts.email)] : undefined, ph: sha(opts.phone?.replace(/\D/g, "")) ? [sha(opts.phone?.replace(/\D/g, ""))] : undefined },
          custom_data: { value: opts.value, currency: opts.currency },
        },
      ],
    };
    if (p.testEventCode) body.test_event_code = p.testEventCode;
    const res = await fetch(`https://graph.facebook.com/v19.0/${p.pixelId}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { sent: res.ok };
  } catch {
    return { sent: false };
  }
}
