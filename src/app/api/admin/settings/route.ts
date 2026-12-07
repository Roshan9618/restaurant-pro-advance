import { adminRoute, json, ok } from "@/lib/api";
import { RestaurantSettings } from "@/models";
import { getSettings } from "@/lib/settings";

// Everything an owner may edit from the Settings + CMS screens.
const EDITABLE = [
  "name", "tagline", "logoUrl", "faviconUrl", "heroImageUrl", "storyImageUrl", "heroTitle", "heroSubtitle", "welcomeMessage", "story", "history", "mission", "vision", "qualityInfo",
  "address", "mapEmbedUrl", "phone", "whatsapp", "email", "openingHours", "delivery", "tax", "currency", "currencySymbol", "theme", "homepageSections", "seo", "social",
  "footerText", "navigation", "chefs", "reservation", "payments", "demoMode",
];

export const GET = adminRoute("manager", async () => ok({ settings: await getSettings(), razorpayConfigured: !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) }));

export const PUT = adminRoute("owner", async (req) => {
  const body = await json(req);
  const set: any = {};
  for (const k of EDITABLE) if (body[k] !== undefined) set[k] = body[k];
  if (set.payments?.razorpayEnabled && !(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)) {
    set.payments.razorpayEnabled = false; // cannot enable without server keys
  }
  await RestaurantSettings.updateOne({ key: "main" }, { $set: set }, { upsert: true });
  return ok({ settings: await getSettings() });
});
