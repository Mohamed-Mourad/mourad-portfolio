/*
  Per-IP rate limit for the contact form: 5 messages per 10 minutes. In memory for now, behind an
  interface so it can move to a shared store (KV) without touching the callers. In memory means
  per server instance; on serverless it resets with cold starts, which is acceptable as a first
  line next to the honeypot and the minimum time to submit.
*/
export interface RateLimiter {
  /** Records one attempt for key; false if the key is over its limit. */
  hit(key: string): Promise<boolean>;
}

export class MemoryRateLimiter implements RateLimiter {
  private hits = new Map<string, number[]>();
  constructor(
    private limit = 5,
    private windowMs = 10 * 60 * 1000,
  ) {}
  async hit(key: string): Promise<boolean> {
    const now = Date.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 10_000) for (const [k, v] of this.hits) if (v.every((t) => now - t >= this.windowMs)) this.hits.delete(k);
    return recent.length <= this.limit;
  }
}

export const contactLimiter: RateLimiter = new MemoryRateLimiter();
