import { Types } from "mongoose";
import { Coupon, MenuItem, FoodAddon, Order } from "@/models";
import { HttpError } from "./api";

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export type CartLineInput = {
  itemId: string;
  quantity: number;
  portion?: string;
  addonIds?: string[];
  customizations?: { name: string; choice: string }[];
};

export type PricedLine = {
  menuItem: Types.ObjectId;
  category: Types.ObjectId;
  name: string;
  portion?: string;
  addons: { name: string; price: number }[];
  customizations: { name: string; choice: string }[];
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

/** Server-side authoritative pricing. Client prices are never trusted. */
export async function priceLines(lines: CartLineInput[]): Promise<PricedLine[]> {
  if (!lines.length) throw new HttpError("Your cart is empty");
  const items = await MenuItem.find({ _id: { $in: lines.map((l) => l.itemId) } }).lean();
  const byId = new Map<string, any>(items.map((i) => [String(i._id), i]));
  const addonIds = [...new Set(lines.flatMap((l) => l.addonIds ?? []))];
  const addons = addonIds.length ? await FoodAddon.find({ _id: { $in: addonIds } }).lean() : [];
  const addonMap = new Map<string, any>(addons.map((a) => [String(a._id), a]));

  return lines.map((l) => {
    const item = byId.get(l.itemId);
    if (!item) throw new HttpError("An item in your cart no longer exists");
    if (!item.available) throw new HttpError(`${item.name} is currently unavailable`);
    let unit = item.basePrice;
    let portionName: string | undefined;
    if (l.portion) {
      const p = item.portions?.find((x) => x.name === l.portion);
      if (!p) throw new HttpError(`Invalid portion for ${item.name}`);
      unit = p.price ?? unit;
      portionName = p.name ?? undefined;
    }
    const chosenAddons = (l.addonIds ?? []).map((id) => {
      const a = addonMap.get(id);
      if (!a || !a.available) throw new HttpError("An add-on is unavailable");
      if (!item.addons?.some((x) => String(x) === id)) throw new HttpError(`Add-on not valid for ${item.name}`);
      return { name: a.name, price: a.price };
    });
    const customizations = (l.customizations ?? []).map((c) => {
      const def = item.customizations?.find((d) => d.name === c.name);
      if (!def || !def.options.includes(c.choice)) throw new HttpError(`Invalid option for ${item.name}`);
      return { name: c.name, choice: c.choice };
    });
    const addonSum = chosenAddons.reduce((s, a) => s + a.price, 0);
    const unitPrice = round2(unit + addonSum);
    return {
      menuItem: item._id as Types.ObjectId,
      category: item.category as Types.ObjectId,
      name: item.name,
      portion: portionName,
      addons: chosenAddons,
      customizations,
      unitPrice,
      quantity: l.quantity,
      lineTotal: round2(unitPrice * l.quantity),
    };
  });
}

export type CouponResult = { code: string; discount: number; description?: string } | null;

export async function evaluateCoupon(code: string | undefined, subtotal: number, customerId?: string): Promise<CouponResult> {
  if (!code) return null;
  const c = await Coupon.findOne({ code: code.trim().toUpperCase() }).lean();
  const now = new Date();
  if (!c || !c.active) throw new HttpError("Invalid coupon code");
  if (c.startsAt && c.startsAt > now) throw new HttpError("This coupon is not active yet");
  if (c.expiresAt && c.expiresAt < now) throw new HttpError("This coupon has expired");
  if (c.usageLimit && c.usedCount >= c.usageLimit) throw new HttpError("This coupon has reached its usage limit");
  if (subtotal < (c.minOrder ?? 0)) throw new HttpError(`Minimum order of ${c.minOrder} required for this coupon`);
  if (c.perCustomerLimit && customerId) {
    const used = await Order.countDocuments({ customer: customerId, couponCode: c.code, status: { $ne: "cancelled" } });
    if (used >= c.perCustomerLimit) throw new HttpError("You have already used this coupon the maximum number of times");
  }
  let discount = c.type === "percent" ? (subtotal * c.value) / 100 : c.value;
  if (c.type === "percent" && c.maxDiscount) discount = Math.min(discount, c.maxDiscount);
  discount = round2(Math.min(discount, subtotal));
  return { code: c.code, discount, description: c.description ?? undefined };
}

export type Totals = { subtotal: number; discount: number; taxAmount: number; deliveryCharge: number; total: number };

export function computeTotals(
  lines: PricedLine[],
  discount: number,
  type: "delivery" | "takeaway",
  s: { delivery: { charge: number; freeAbove: number }; tax: { percent: number; inclusive: boolean } }
): Totals {
  const subtotal = round2(lines.reduce((a, l) => a + l.lineTotal, 0));
  const taxable = Math.max(0, subtotal - discount);
  const pct = s.tax.percent / 100;
  const taxAmount = s.tax.inclusive ? round2(taxable - taxable / (1 + pct)) : round2(taxable * pct);
  let deliveryCharge = 0;
  if (type === "delivery") deliveryCharge = s.delivery.freeAbove > 0 && taxable >= s.delivery.freeAbove ? 0 : s.delivery.charge;
  const total = round2(taxable + (s.tax.inclusive ? 0 : taxAmount) + deliveryCharge);
  return { subtotal, discount, taxAmount, deliveryCharge, total };
}
