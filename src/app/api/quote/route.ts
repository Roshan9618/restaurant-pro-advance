import { publicRoute, json, ok } from "@/lib/api";
import { quoteSchema } from "@/lib/validators";
import { computeTotals, evaluateCoupon, priceLines } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { getCustomerSession } from "@/lib/auth";

/** Authoritative price preview used by the cart/checkout and coupon validation. */
export const POST = publicRoute({ name: "quote", limit: 60 }, async (req) => {
  const body = quoteSchema.parse(await json(req));
  const [s, session] = await Promise.all([getSettings(), getCustomerSession(req)]);
  const lines = await priceLines(body.items);
  const gross = lines.reduce((a, l) => a + l.lineTotal, 0);
  const coupon = await evaluateCoupon(body.couponCode, gross, session?.sub);
  const totals = computeTotals(lines, coupon?.discount ?? 0, body.type, s);
  const minOk = body.type !== "delivery" || gross >= (s.delivery.minOrder ?? 0);
  return ok({ lines, totals, coupon, minOrder: s.delivery.minOrder, minOrderMet: minOk, taxLabel: s.tax.label, taxInclusive: s.tax.inclusive });
});
