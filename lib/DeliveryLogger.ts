import fs from "node:fs";
import path from "node:path";
import type { DeliveryRecord } from "./types";

export class DeliveryLogger {
  private memory: DeliveryRecord[] = [];

  constructor(private readonly logPath: string) {
    try {
      fs.mkdirSync(path.dirname(this.logPath), { recursive: true });
    } catch {
      /* memory-only fallback (e.g. unexpected read-only FS) */
    }
  }

  append(delivery: DeliveryRecord): void {
    this.memory.push(delivery);
    if (this.memory.length > 200) this.memory = this.memory.slice(-200);
    try {
      const line = JSON.stringify(delivery);
      fs.appendFileSync(this.logPath, `${line}\n`);
    } catch {
      /* keep memory copy */
    }
  }

  recent(limit = 25): DeliveryRecord[] {
    try {
      if (fs.existsSync(this.logPath)) {
        const content = fs.readFileSync(this.logPath, "utf8");
        const lines = content.split(/\r?\n/).filter((line) => line.trim() !== "");
        if (lines.length > 0) {
          const entries: DeliveryRecord[] = [];
          for (const line of lines.slice(-limit).reverse()) {
            try {
              entries.push(JSON.parse(line) as DeliveryRecord);
            } catch {
              /* skip bad lines */
            }
          }
          return entries;
        }
      }
    } catch {
      /* fall through to memory */
    }
    return this.memory.slice(-limit).reverse();
  }

  path(): string {
    return this.logPath;
  }
}
