import { NextResponse } from "next/server";
import { publicRoute, json, fail } from "@/lib/api";
import { loginSchema } from "@/lib/validators";
import { Customer } from "@/models";
import { verifyPassword, signToken, CUSTOMER_COOKIE, cookieOpts } from "@/lib/auth";

export const POST = publicRoute({ name: "login", limit: 10, windowSec: 600 }, async (req) => {
  const { email, password } = loginSchema.parse(await json(req));
  const c = await Customer.findOne({ email, registered: true }).select("+passwordHash");
  // Same message for unknown email / wrong password / blocked: no account enumeration.
  if (!c || !c.passwordHash || c.blocked || !(await verifyPassword(password, c.passwordHash))) return fail("Invalid email or password", 401);
  const token = await signToken({ sub: String(c._id), name: c.name, kind: "customer" }, "30d");
  const res = NextResponse.json({ ok: true, customer: { id: c._id, name: c.name, email: c.email } });
  res.cookies.set(CUSTOMER_COOKIE, token, cookieOpts(60 * 60 * 24 * 30));
  return res;
});
