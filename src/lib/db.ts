import mongoose from "mongoose";

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const g = globalThis as unknown as { _mongoose?: Cache };
const cache: Cache = g._mongoose ?? (g._mongoose = { conn: null, promise: null });

/** Cached connection – safe for Vercel serverless and Next.js hot reload. */
export async function connectDB() {
  // Read lazily (not at import time) so scripts can load .env.local before connecting.
  const MONGODB_URI = process.env.MONGODB_URI?.trim();
  if (!MONGODB_URI) throw new Error("MONGODB_URI is not set. Put it in .env.local (project root) as MONGODB_URI=mongodb+srv://...");
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    cache.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
  }
  try {
    cache.conn = await cache.promise;
  } catch (e) {
    cache.promise = null;
    throw e;
  }
  return cache.conn;
}

/**
 * Run fn inside a transaction when the deployment supports it (Atlas replica sets do).
 * Falls back to running without a transaction on standalone servers.
 */
export async function withTransaction<T>(fn: (session: mongoose.ClientSession | undefined) => Promise<T>): Promise<T> {
  await connectDB();
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (e: any) {
    if (/Transaction numbers are only allowed|replica set|not supported/i.test(String(e?.message))) {
      return fn(undefined);
    }
    throw e;
  } finally {
    await session.endSession();
  }
}
