import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { LeadInput, RateLimitResult } from "./types";
import { getRedis } from "./redis";

export class Honeypot {
  constructor(private readonly field = "website_url") {}

  isFilled(input: LeadInput): boolean {
    if (!(this.field in input)) return false;
    const value = input[this.field];
    if (value === null || value === undefined) return false;
    return String(value).trim() !== "";
  }

  fieldName(): string {
    return this.field;
  }
}

export class DisposableEmailBlocklist {
  private domains: Record<string, true> | null = null;

  constructor(
    private readonly listPath: string,
    private readonly bundled: string[] = [],
  ) {}

  isBlocked(email: string): boolean {
    const normalized = email.trim().toLowerCase();
    const at = normalized.lastIndexOf("@");
    if (at === -1) return false;
    const domain = normalized.slice(at + 1);
    if (!domain) return false;
    return Boolean(this.load()[domain]);
  }

  private load(): Record<string, true> {
    if (this.domains) return this.domains;
    this.domains = {};

    for (const d of this.bundled) {
      const domain = d.trim().toLowerCase();
      if (domain) this.domains[domain] = true;
    }

    try {
      if (fs.existsSync(this.listPath)) {
        const lines = fs.readFileSync(this.listPath, "utf8").split(/\r?\n/);
        for (const raw of lines) {
          const line = raw.trim().toLowerCase();
          if (!line || line.startsWith("#")) continue;
          this.domains[line] = true;
        }
      }
    } catch {
      /* bundled list is enough on serverless */
    }
    return this.domains;
  }
}

/**
 * Redis-backed rate limiter with in-memory + file fallback for demos/tests.
 */
export class RateLimiter {
  private static memory: Record<string, { start: number; count: number }> = {};

  constructor(
    private readonly storageDir: string,
    private readonly limit: number,
    private readonly windowSeconds: number,
    private readonly preferMemory = false,
  ) {
    try {
      fs.mkdirSync(this.storageDir, { recursive: true });
    } catch {
      /* memory fallback */
    }
  }

  async hit(key: string): Promise<RateLimitResult> {
    if (this.preferMemory) {
      return this.hitLocal(key, "memory");
    }

    const redisResult = await this.hitRedis(key);
    if (redisResult) return redisResult;

    return this.hitLocal(key, "file");
  }

  private async hitRedis(key: string): Promise<RateLimitResult | null> {
    try {
      const redis = await getRedis();
      if (!redis) return null;

      const bucket = `rl:${safeKey(key)}`;
      const count = await redis.incr(bucket);
      if (count === 1) {
        await redis.expire(bucket, this.windowSeconds);
      }

      const ttl = await redis.ttl(bucket);
      const reset = Math.max(1, ttl > 0 ? ttl : this.windowSeconds);
      const allowed = count <= this.limit;
      const remaining = Math.max(0, this.limit - count);

      return {
        allowed,
        limit: this.limit,
        remaining,
        reset,
        backend: "redis",
      };
    } catch {
      return null;
    }
  }

  private hitLocal(key: string, backend: "memory" | "file"): RateLimitResult {
    const safe = safeKey(key);
    const now = Math.floor(Date.now() / 1000);
    let bucket = { start: now, count: 0 };

    if (backend === "memory") {
      if (RateLimiter.memory[safe]) {
        bucket = { ...RateLimiter.memory[safe] };
      }
    } else {
      const filePath = path.join(this.storageDir, `${safe}.json`);
      if (fs.existsSync(filePath)) {
        try {
          const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as { start?: number; count?: number };
          if (typeof raw.start === "number" && typeof raw.count === "number") {
            bucket = { start: raw.start, count: raw.count };
          }
        } catch {
          /* reset bucket */
        }
      }
    }

    if (now - bucket.start >= this.windowSeconds) {
      bucket = { start: now, count: 0 };
    }

    bucket.count += 1;

    if (backend === "memory") {
      RateLimiter.memory[safe] = bucket;
    } else {
      const filePath = path.join(this.storageDir, `${safe}.json`);
      fs.writeFileSync(filePath, JSON.stringify(bucket));
    }

    const reset = Math.max(1, this.windowSeconds - (now - bucket.start));
    const allowed = bucket.count <= this.limit;
    const remaining = Math.max(0, this.limit - bucket.count);

    return {
      allowed,
      limit: this.limit,
      remaining,
      reset,
      backend,
    };
  }

  static clearMemory(): void {
    RateLimiter.memory = {};
  }
}

/**
 * Blocks duplicate leads sharing the same email + campaign within a time window.
 */
export class DuplicateFingerprint {
  private static memory: Record<string, number> = {};

  constructor(
    private readonly storageDir: string,
    private readonly windowSeconds: number,
    private readonly preferMemory = false,
  ) {
    try {
      fs.mkdirSync(this.storageDir, { recursive: true });
    } catch {
      /* memory fallback */
    }
  }

  async isDuplicate(email: string, campaign: string | null): Promise<boolean> {
    const key = fingerprintKey(email, campaign);

    if (this.preferMemory) {
      return this.memoryHas(key);
    }

    try {
      const redis = await getRedis();
      if (redis) {
        const exists = await redis.exists(`fp:${key}`);
        if (exists === 1) return true;
      }
    } catch {
      /* fall through */
    }

    return this.fileHas(key);
  }

  async remember(email: string, campaign: string | null): Promise<void> {
    const key = fingerprintKey(email, campaign);
    const expires = Math.floor(Date.now() / 1000) + this.windowSeconds;

    if (this.preferMemory) {
      DuplicateFingerprint.memory[key] = expires;
      return;
    }

    try {
      const redis = await getRedis();
      if (redis) {
        await redis.setex(`fp:${key}`, this.windowSeconds, "1");
        return;
      }
    } catch {
      /* fall through */
    }

    const filePath = path.join(this.storageDir, `${key}.json`);
    fs.writeFileSync(filePath, JSON.stringify({ expires }));
  }

  static clearMemory(): void {
    DuplicateFingerprint.memory = {};
  }

  private memoryHas(key: string): boolean {
    const expires = DuplicateFingerprint.memory[key];
    if (expires === undefined) return false;
    if (expires < Math.floor(Date.now() / 1000)) {
      delete DuplicateFingerprint.memory[key];
      return false;
    }
    return true;
  }

  private fileHas(key: string): boolean {
    const filePath = path.join(this.storageDir, `${key}.json`);
    if (!fs.existsSync(filePath)) return false;

    try {
      const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as { expires?: number };
      const expires = typeof raw.expires === "number" ? raw.expires : 0;
      if (expires < Math.floor(Date.now() / 1000)) {
        fs.unlinkSync(filePath);
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }
}

/** Facade composing spam layers used by LeadIntake. */
export class SpamProtection {
  readonly honeypot: Honeypot;
  readonly rateLimiter: RateLimiter;
  readonly disposable: DisposableEmailBlocklist;
  readonly duplicates: DuplicateFingerprint;

  constructor(options: {
    disposableListPath: string;
    rateLimitDir: string;
    fingerprintDir: string;
    rateLimit: number;
    rateWindow: number;
    duplicateWindow: number;
    preferMemory?: boolean;
    bundledDisposableDomains?: string[];
  }) {
    const preferMemory = options.preferMemory ?? false;
    this.honeypot = new Honeypot("website_url");
    this.rateLimiter = new RateLimiter(
      options.rateLimitDir,
      options.rateLimit,
      options.rateWindow,
      preferMemory,
    );
    this.disposable = new DisposableEmailBlocklist(
      options.disposableListPath,
      options.bundledDisposableDomains ?? [],
    );
    this.duplicates = new DuplicateFingerprint(
      options.fingerprintDir,
      options.duplicateWindow,
      preferMemory,
    );
  }
}

function safeKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9._:-]/g, "_") || "unknown";
}

function fingerprintKey(email: string, campaign: string | null): string {
  const raw = `${email.trim().toLowerCase()}|${String(campaign ?? "").trim().toLowerCase()}`;
  return createHash("sha256").update(raw).digest("hex");
}
