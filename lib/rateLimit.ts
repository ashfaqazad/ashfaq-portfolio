// In-memory, per server instance. Good enough for a portfolio; on serverless
// hosts each instance has its own memory, so for a strict global limit swap
// this for Redis/Upstash.

/** Returns a function that records a hit for `key` and says whether it is over the limit. */
export function createRateLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();

  return function isLimited(key: string): boolean {
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter(t => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return true;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) {
      for (const [k, v] of hits) if (v.every(t => now - t >= windowMs)) hits.delete(k);
    }
    return false;
  };
}

export function clientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}
