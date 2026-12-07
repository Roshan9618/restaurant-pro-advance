import { customerRoute, json, ok, fail } from "@/lib/api";
import { Customer } from "@/models";
import { z } from "zod";
import { hashPassword, verifyPassword } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().regex(/^[+]?[0-9\s-]{8,15}$/).optional(),
  currentPassword: z.string().max(100).optional(),
  newPassword: z.string().min(8).max(100).optional(),
});

export const GET = customerRoute(async (_req, _ctx, id) => {
  const c = await Customer.findById(id).select("name email phone createdAt").lean();
  return ok({ profile: JSON.parse(JSON.stringify(c)) });
});

export const PUT = customerRoute(async (req, _ctx, id) => {
  const b = schema.parse(await json(req));
  const c = await Customer.findById(id).select("+passwordHash");
  if (!c) return fail("Not found", 404);
  if (b.name) c.name = b.name;
  if (b.phone) c.phone = b.phone;
  if (b.newPassword) {
    if (!b.currentPassword || !c.passwordHash || !(await verifyPassword(b.currentPassword, c.passwordHash))) return fail("Current password is incorrect", 400);
    c.passwordHash = await hashPassword(b.newPassword);
  }
  await c.save();
  return ok({});
});
