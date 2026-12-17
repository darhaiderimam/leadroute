import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  DisposableEmailBlocklist,
  DuplicateFingerprint,
  Honeypot,
  RateLimiter,
} from "@/lib/SpamProtection";

describe("SpamProtection", () => {
  afterEach(() => {
    RateLimiter.clearMemory();
    DuplicateFingerprint.clearMemory();
  });

  it("detects a filled honeypot", () => {
    const hp = new Honeypot("website_url");
    expect(hp.isFilled({ website_url: "" })).toBe(false);
    expect(hp.isFilled({})).toBe(false);
    expect(hp.isFilled({ website_url: "http://spam.test" })).toBe(true);
  });

  it("blocks disposable email domains", () => {
    const list = new DisposableEmailBlocklist(
      path.join(__dirname, "..", "data", "disposable-domains.txt"),
    );
    expect(list.isBlocked("user@mailinator.com")).toBe(true);
    expect(list.isBlocked("User@YopMail.com")).toBe(true);
    expect(list.isBlocked("alex@example.com")).toBe(false);
  });

  it("rate limits with memory backend", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "leadroute-rl-"));
    const limiter = new RateLimiter(dir, 3, 60, true);

    expect((await limiter.hit("ip:1.1.1.1")).allowed).toBe(true);
    expect((await limiter.hit("ip:1.1.1.1")).allowed).toBe(true);
    expect((await limiter.hit("ip:1.1.1.1")).allowed).toBe(true);
    const blocked = await limiter.hit("ip:1.1.1.1");
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.backend).toBe("memory");
  });

  it("detects duplicate fingerprint within window", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "leadroute-fp-"));
    const fp = new DuplicateFingerprint(dir, 300, true);

    expect(await fp.isDuplicate("a@example.com", "brand-q1")).toBe(false);
    await fp.remember("a@example.com", "brand-q1");
    expect(await fp.isDuplicate("A@Example.com", "brand-q1")).toBe(true);
    expect(await fp.isDuplicate("a@example.com", "other")).toBe(false);
  });
});
