import fs from "node:fs";
import path from "node:path";
import type { DeliveryRecord } from "./types";

export class DeliveryLogger {
  constructor(private readonly logPath: string) {
    fs.mkdirSync(path.dirname(this.logPath), { recursive: true });
  }

  append(delivery: DeliveryRecord): void {
    const line = JSON.stringify(delivery);
    fs.appendFileSync(this.logPath, `${line}\n`);
  }

  recent(limit = 25): DeliveryRecord[] {
    if (!fs.existsSync(this.logPath)) return [];

    const content = fs.readFileSync(this.logPath, "utf8");
    const lines = content.split(/\r?\n/).filter((line) => line.trim() !== "");
    if (lines.length === 0) return [];

    const slice = lines.slice(-limit);
    const entries: DeliveryRecord[] = [];
    for (const line of slice.reverse()) {
      try {
        const decoded = JSON.parse(line) as DeliveryRecord;
        entries.push(decoded);
      } catch {
        /* skip bad lines */
      }
    }
    return entries;
  }

  path(): string {
    return this.logPath;
  }
}
