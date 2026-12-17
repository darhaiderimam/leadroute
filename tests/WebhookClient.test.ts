import { describe, expect, it } from "vitest";
import { HmacSigner, WebhookClient } from "@/lib/WebhookClient";
import type { Lead, RouteDecision } from "@/lib/types";

const sampleLead: Lead = {
  id: "abc123",
  name: "Alex",
  email: "alex@example.com",
  phone: null,
  source: "google",
  campaign: "brand-q1",
  utm: {},
  message: null,
  metadata: {},
  receivedAt: new Date().toISOString(),
};

describe("HmacSigner", () => {
  it("signs payload", () => {
    const signer = new HmacSigner("secret");
    expect(signer.enabled()).toBe(true);
    const sig = signer.sign('{"ok":true}');
    expect(sig.startsWith("sha256=")).toBe(true);
    expect(signer.headerName()).toBe("X-LeadRoute-Signature");
  });

  it("is disabled when secret empty", () => {
    expect(new HmacSigner("").enabled()).toBe(false);
  });
});

describe("WebhookClient", () => {
  it("logs dry-run deliveries without calling the network", async () => {
    const client = new WebhookClient(new HmacSigner(""));
    const decision: RouteDecision = {
      matched: true,
      ruleName: "paid-search",
      destinations: ["https://example.com/hook"],
      source: "google",
      campaign: "brand-q1",
    };

    const results = await client.deliver(sampleLead, decision, true);
    expect(results).toHaveLength(1);
    expect(results[0]?.status).toBe("dry_run");
    expect(results[0]?.dry_run).toBe(true);
    expect(results[0]?.url).toBe("https://example.com/hook");
  });

  it("skips when no route matched", async () => {
    const client = new WebhookClient(new HmacSigner(""));
    const decision: RouteDecision = {
      matched: false,
      ruleName: "none",
      destinations: [],
      source: "x",
      campaign: null,
    };
    const results = await client.deliver(sampleLead, decision, true);
    expect(results[0]?.status).toBe("skipped");
    expect(results[0]?.error).toBe("no_matching_route");
  });
});
