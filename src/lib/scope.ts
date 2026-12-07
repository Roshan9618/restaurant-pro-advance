import { isDemoMode } from "./settings";

/**
 * Demo isolation. While demoMode is ON, only demo records are shown/created.
 * When it is OFF, demo records are excluded everywhere, so demo revenue never
 * mixes with real business revenue.
 */
export async function demoScope() {
  const demo = await isDemoMode();
  return { demo, filter: demo ? { isDemo: true } : { isDemo: { $ne: true } } } as const;
}

/** Orders that count as revenue: not cancelled, not failed, and online payments must be verified. */
export const REVENUE_MATCH = {
  status: { $ne: "cancelled" },
  paymentStatus: { $nin: ["failed"] },
  $or: [{ paymentMethod: { $ne: "razorpay" } }, { paymentStatus: { $in: ["paid", "refunded", "partially_refunded"] } }],
};
