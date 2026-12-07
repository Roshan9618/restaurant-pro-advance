import { connectDB } from "./db";
import { RestaurantSettings, PixelSettings } from "@/models";

/** Always returns the singleton settings document (creating defaults on first use). */
export async function getSettings() {
  await connectDB();
  let s = await RestaurantSettings.findOne({ key: "main" }).lean();
  if (!s) {
    await RestaurantSettings.create({ key: "main" });
    s = await RestaurantSettings.findOne({ key: "main" }).lean();
  }
  return JSON.parse(JSON.stringify(s));
}

export async function getPixelSettings() {
  await connectDB();
  let p = await PixelSettings.findOne({ key: "main" }).lean();
  if (!p) {
    await PixelSettings.create({ key: "main" });
    p = await PixelSettings.findOne({ key: "main" }).lean();
  }
  return JSON.parse(JSON.stringify(p));
}

/** Records created while demoMode is on are flagged isDemo so reports can exclude them. */
export async function isDemoMode() {
  const s = await getSettings();
  return !!s.demoMode;
}
