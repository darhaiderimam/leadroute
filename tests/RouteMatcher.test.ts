import path from "node:path";
import { describe, expect, it } from "vitest";
import { RouteMatcher } from "@/lib/RouteMatcher";

describe("RouteMatcher", () => {
  const matcher = new RouteMatcher(path.join(__dirname, "..", "config", "routes.json"));

  it("matches paid search", () => {
    const decision = matcher.match("google", "brand-q1");
    expect(decision.matched).toBe(true);
    expect(decision.ruleName).toBe("paid-search");
    expect(decision.destinations.length).toBeGreaterThan(0);
  });

  it("matches meta with multiple destinations", () => {
    const decision = matcher.match("meta", null);
    expect(decision.matched).toBe(true);
    expect(decision.ruleName).toBe("meta-leads");
    expect(decision.destinations).toHaveLength(2);
  });

  it("falls back to default", () => {
    const decision = matcher.match("partner-portal", "spring");
    expect(decision.matched).toBe(true);
    expect(decision.ruleName).toBe("default");
  });

  it("matches newsletter glob", () => {
    const decision = matcher.match("newsletter", "weekly");
    expect(decision.ruleName).toBe("newsletter");
  });
});
