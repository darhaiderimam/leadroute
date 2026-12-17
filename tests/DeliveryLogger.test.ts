import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DeliveryLogger } from "@/lib/DeliveryLogger";

describe("DeliveryLogger", () => {
  it("appends and reads recent JSONL entries", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "leadroute-log-"));
    const logPath = path.join(dir, "deliveries.jsonl");
    const logger = new DeliveryLogger(logPath);

    logger.append({
      at: "2026-01-01T00:00:00.000Z",
      lead_id: "1",
      rule: "default",
      url: "https://example.com",
      status: "dry_run",
      http_code: null,
      dry_run: true,
      error: null,
    });
    logger.append({
      at: "2026-01-01T00:01:00.000Z",
      lead_id: "2",
      rule: "paid-search",
      url: "https://example.com",
      status: "dry_run",
      http_code: null,
      dry_run: true,
      error: null,
    });

    const recent = logger.recent(10);
    expect(recent).toHaveLength(2);
    expect(recent[0]?.lead_id).toBe("2");
    expect(recent[1]?.lead_id).toBe("1");
  });
});
