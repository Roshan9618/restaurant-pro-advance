/**
 * Sliding-window in-memory rate limiter.
 * NOTE: on Vercel each serverless instance has its own memory, so this is a best-effort
 * first line of defence. For strict global limits swap `store` for Upstash Redis / Vercel KV.
 */
type Hit = { count: number; reset: number };
const g = globalThis as unknown as { _rl?: Map<string, Hit> };
const store: Map<string, Hit> = g._rl ?? (g._rl = new Map());

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const hit = store.get(key);
  if (!hit || hit.reset < now) {
    store.set(key, { count: 1, reset: now + windowMs });
    if (store.size > 5000) for (const [k, v] of store) if (v.reset < now) store.delete(k);
    return { allowed: true, remaining: limit - 1, retryAfter: 0 };
  }
  hit.count++;
  const allowed = hit.count <= limit;
  return { allowed, remaining: Math.max(0, limit - hit.count), retryAfter: allowed ? 0 : Math.ceil((hit.reset - now) / 1000) };
}
