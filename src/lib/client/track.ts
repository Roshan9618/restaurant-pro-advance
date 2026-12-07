"use client";

/* Privacy-conscious first-party analytics + Meta Pixel helpers (browser only). */

const rand = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : Math.random().toString(36).slice(2) + Date.now().toString(36));

function safeGet(s: Storage | undefined, k: string) { try { return s?.getItem(k) ?? null; } catch { return null; } }
function safeSet(s: Storage | undefined, k: string, v: string) { try { s?.setItem(k, v); } catch {} }

export function ids() {
  if (typeof window === "undefined") return { visitorId: "", sessionId: "" };
  let visitorId = safeGet(localStorage, "rp_vid");
  if (!visitorId) { visitorId = rand(); safeSet(localStorage, "rp_vid", visitorId); }
  let sessionId = safeGet(sessionStorage, "rp_sid");
  if (!sessionId) { sessionId = rand(); safeSet(sessionStorage, "rp_sid", sessionId); }
  return { visitorId, sessionId };
}

function utm() {
  const stored = safeGet(sessionStorage, "rp_utm");
  if (stored) return JSON.parse(stored);
  const p = new URLSearchParams(location.search);
  const u = { source: p.get("utm_source") || undefined, medium: p.get("utm_medium") || undefined, campaign: p.get("utm_campaign") || undefined };
  if (u.source || u.medium || u.campaign) safeSet(sessionStorage, "rp_utm", JSON.stringify(u));
  return u;
}

export type TrackType = "page_view" | "menu_view" | "item_view" | "add_to_cart" | "checkout_start" | "whatsapp_click" | "contact_submit" | "reservation_submit" | "file_download" | "search" | "coupon_applied";

export function track(type: TrackType, extra: { refId?: string; value?: number } = {}) {
  if (typeof window === "undefined") return;
  const { visitorId, sessionId } = ids();
  const body = JSON.stringify({ type, visitorId, sessionId, path: location.pathname, utm: utm(), referrer: document.referrer || undefined, ...extra });
  try {
    if (navigator.sendBeacon) navigator.sendBeacon("/api/analytics/track", new Blob([body], { type: "application/json" }));
    else fetch("/api/analytics/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
  } catch {}
}

/* ---------------- Meta Pixel ---------------- */
declare global { interface Window { fbq?: any; _fbq?: any } }

export const CONSENT_KEY = "rp_consent"; // "granted" | "denied"
export const getConsent = () => safeGet(typeof localStorage === "undefined" ? undefined : localStorage, CONSENT_KEY);
export const setConsent = (v: "granted" | "denied") => { safeSet(localStorage, CONSENT_KEY, v); window.dispatchEvent(new Event("rp-consent")); };

/** Fire a standard Meta Pixel event if the pixel is loaded (it only loads when enabled + consent given). */
export function pixel(event: string, params?: Record<string, unknown>, eventID?: string) {
  if (typeof window === "undefined" || !window.fbq) return;
  if (eventID) window.fbq("track", event, params ?? {}, { eventID });
  else window.fbq("track", event, params ?? {});
}

/** One-shot guard (per browser) to avoid duplicate events, e.g. on re-render or refresh. */
export function once(key: string) {
  const k = `rp_once_${key}`;
  if (safeGet(localStorage, k)) return false;
  safeSet(localStorage, k, "1");
  return true;
}
