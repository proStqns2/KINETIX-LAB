/** Compteurs en mémoire : ils valent pour UNE instance serverless, pas pour tout le trafic. */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();
  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly now: () => number,
  ) {}

  allow(key: string): boolean {
    const since = this.now() - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((t) => t > since);
    const allowed = recent.length < this.max;
    if (allowed) recent.push(this.now());
    this.hits.set(key, recent);
    if (this.hits.size > 5000) this.prune(since);
    return allowed;
  }

  private prune(since: number): void {
    for (const [key, times] of this.hits) if (!times.some((t) => t > since)) this.hits.delete(key);
  }
}

export class DailyQuota {
  private day = '';
  private count = 0;
  constructor(
    private readonly max: number,
    private readonly now: () => number,
  ) {}

  take(): boolean {
    const today = new Date(this.now()).toISOString().slice(0, 10);
    if (today !== this.day) {
      this.day = today;
      this.count = 0;
    }
    if (this.count >= this.max) return false;
    this.count += 1;
    return true;
  }
}
