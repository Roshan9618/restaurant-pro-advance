import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

export const ADMIN_COOKIE = "rp_admin";
export const CUSTOMER_COOKIE = "rp_customer";

export type AdminRole = "owner" | "manager" | "staff";
export type AdminSession = { sub: string; role: AdminRole; name: string; kind: "admin" };
export type CustomerSession = { sub: string; name: string; kind: "customer" };

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set (min 32 characters)");
  return new TextEncoder().encode(s);
}

export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const verifyPassword = (p: string, hash: string) => bcrypt.compare(p, hash);

export async function signToken(payload: AdminSession | CustomerSession, expires: string) {
  return new SignJWT(payload as any).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(expires).sign(secret());
}

export async function readToken<T>(token?: string): Promise<T | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as T;
  } catch {
    return null;
  }
}

export const cookieOpts = (maxAgeSec: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: maxAgeSec,
});

export async function getAdminSession(req?: NextRequest): Promise<AdminSession | null> {
  const token = req ? req.cookies.get(ADMIN_COOKIE)?.value : cookies().get(ADMIN_COOKIE)?.value;
  const s = await readToken<AdminSession>(token);
  return s?.kind === "admin" ? s : null;
}

export async function getCustomerSession(req?: NextRequest): Promise<CustomerSession | null> {
  const token = req ? req.cookies.get(CUSTOMER_COOKIE)?.value : cookies().get(CUSTOMER_COOKIE)?.value;
  const s = await readToken<CustomerSession>(token);
  return s?.kind === "customer" ? s : null;
}

const RANK: Record<AdminRole, number> = { staff: 1, manager: 2, owner: 3 };
export const hasRole = (s: AdminSession | null, min: AdminRole) => !!s && RANK[s.role] >= RANK[min];
