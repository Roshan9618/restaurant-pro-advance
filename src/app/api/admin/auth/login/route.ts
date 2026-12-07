import { NextResponse } from "next/server";
import { publicRoute, json, fail } from "@/lib/api";
import { loginSchema } from "@/lib/validators";
import { Admin } from "@/models";
import { verifyPassword, signToken, ADMIN_COOKIE, cookieOpts } from "@/lib/auth";

export const POST = publicRoute({ name: "admin-login", limit: 6, windowSec: 900 }, async (req) => {
  const { email, password } = loginSchema.parse(await json(req));
  const a = await Admin.findOne({ email }).select("+passwordHash");
  if (!a || !a.active || !(await verifyPassword(password, a.passwordHash))) return fail("Invalid email or password", 401);
  a.lastLoginAt = new Date();
  await a.save();
  const token = await signToken({ sub: String(a._id), role: a.role, name: a.name, kind: "admin" }, "12h");
  const res = NextResponse.json({ ok: true, admin: { name: a.name, role: a.role } });
  res.cookies.set(ADMIN_COOKIE, token, cookieOpts(60 * 60 * 12));
  return res;
});
