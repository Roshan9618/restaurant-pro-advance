import { customerRoute, json, ok, fail } from "@/lib/api";
import { Address } from "@/models";
import { addressSchema } from "@/lib/validators";

export const GET = customerRoute(async (_req, _ctx, id) => {
  const list = await Address.find({ customer: id }).sort({ isDefault: -1, createdAt: -1 }).limit(20).lean();
  return ok({ addresses: JSON.parse(JSON.stringify(list)) });
});

export const POST = customerRoute(async (req, _ctx, id) => {
  const b = addressSchema.parse(await json(req));
  if ((await Address.countDocuments({ customer: id })) >= 10) return fail("You can save up to 10 addresses");
  if (b.isDefault) await Address.updateMany({ customer: id }, { isDefault: false });
  const a = await Address.create({ ...b, customer: id });
  return ok({ id: String(a._id) });
});

export const DELETE = customerRoute(async (req, _ctx, id) => {
  const addrId = req.nextUrl.searchParams.get("id");
  if (!addrId) return fail("Missing id");
  await Address.deleteOne({ _id: addrId, customer: id });
  return ok({});
});
