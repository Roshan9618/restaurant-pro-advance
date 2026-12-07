import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { AdminRole, AdminSession, getAdminSession, getCustomerSession, hasRole } from "./auth";
import { connectDB } from "./db";
import { rateLimit } from "./rate-limit";

export const ok = (data: unknown = {}, init?: ResponseInit) => NextResponse.json({ ok: true, ...(data as object) }, init);
export const fail = (message: string, status = 400, extra?: object) => NextResponse.json({ ok: false, error: message, ...extra }, { status });

export function clientKey(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  return ip;
}

type Ctx<P> = { params: P };

/** Wrap a public handler with DB connect, rate limiting and uniform error handling. */
export function publicRoute<P = any>(
  opts: { limit?: number; windowSec?: number; name: string },
  handler: (req: NextRequest, ctx: Ctx<P>) => Promise<Response>
) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      const rl = rateLimit(`${opts.name}:${clientKey(req)}`, opts.limit ?? 60, (opts.windowSec ?? 60) * 1000);
      if (!rl.allowed) return fail("Too many requests. Please slow down.", 429, { retryAfter: rl.retryAfter });
      await connectDB();
      return await handler(req, ctx);
    } catch (e) {
      return handleError(e);
    }
  };
}

/** Wrap an admin handler: requires valid admin session and minimum role. */
export function adminRoute<P = any>(
  minRole: AdminRole,
  handler: (req: NextRequest, ctx: Ctx<P>, admin: AdminSession) => Promise<Response>
) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      const admin = await getAdminSession(req);
      if (!admin) return fail("Unauthorized", 401);
      if (!hasRole(admin, minRole)) return fail("Forbidden", 403);
      if (req.method !== "GET") {
        const origin = req.headers.get("origin");
        const host = req.headers.get("host");
        if (origin && host && new URL(origin).host !== host) return fail("Bad origin", 403);
      }
      await connectDB();
      return await handler(req, ctx, admin);
    } catch (e) {
      return handleError(e);
    }
  };
}

export function customerRoute<P = any>(handler: (req: NextRequest, ctx: Ctx<P>, customerId: string) => Promise<Response>) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      const s = await getCustomerSession(req);
      if (!s) return fail("Please log in", 401);
      await connectDB();
      return await handler(req, ctx, s.sub);
    } catch (e) {
      return handleError(e);
    }
  };
}

export function handleError(e: unknown) {
  if (e instanceof ZodError) return fail(e.issues[0]?.message ? `${e.issues[0].path.join(".")}: ${e.issues[0].message}` : "Invalid input", 422);
  if (e instanceof HttpError) return fail(e.message, e.status);
  const anyE = e as any;
  if (anyE?.code === 11000) return fail("A record with the same unique value already exists", 409);
  console.error("[api]", e);
  return fail("Something went wrong. Please try again.", 500);
}

export class HttpError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export async function json<T = any>(req: NextRequest): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError("Invalid JSON body", 400);
  }
}

/** Escape user text before using in a regex. */
export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
