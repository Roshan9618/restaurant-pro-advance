import { NextResponse } from "next/server";
import { publicRoute, json, fail } from "@/lib/api";
import { registerSchema } from "@/lib/validators";
import { Customer } from "@/models";
import { hashPassword, signToken, CUSTOMER_COOKIE, cookieOpts } from "@/lib/auth";
import { isDemoMode } from "@/lib/settings";

export const POST = publicRoute({ name: "register", limit: 8, windowSec: 600 }, async (req) => {
  const data = registerSchema.parse(await json(req));
  const existing = await Customer.findOne({ email: data.email, registered: true }).lean();
  if (existing) return fail("An account with this email already exists", 409);
  const passwordHash = await hashPassword(data.password);
  // Promote a previous guest record with the same email if present, otherwise create new.
  const customer = await Customer.findOneAndUpdate(
    { email: data.email },
    { $set: { name: data.name, phone: data.phone, passwordHash, registered: true }, $setOnInsert: { isDemo: await isDemoMode() } },
    { upsert: true, new: true }
  );
  const token = await signToken({ sub: String(customer._id), name: customer.name, kind: "customer" }, "30d");
  const res = NextResponse.json({ ok: true, customer: { id: customer._id, name: customer.name, email: customer.email } });
  res.cookies.set(CUSTOMER_COOKIE, token, cookieOpts(60 * 60 * 24 * 30));
  return res;
});
