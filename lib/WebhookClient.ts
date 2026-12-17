import { createHmac } from "node:crypto";
import { leadToArray } from "./lead";
import { decisionToArray } from "./RouteMatcher";
import type { DeliveryRecord, Lead, RouteDecision } from "./types";

export class HmacSigner {
  constructor(private readonly secret: string) {}

  enabled(): boolean {
    return this.secret !== "";
  }

  sign(payload: string): string {
    return `sha256=${createHmac("sha256", this.secret).update(payload).digest("hex")}`;
  }

  headerName(): string {
    return "X-LeadRoute-Signature";
  }
}

export class WebhookClient {
  constructor(
    private readonly signer: HmacSigner,
    private readonly timeoutSeconds = 8,
  ) {}

  async deliver(lead: Lead, decision: RouteDecision, dryRun: boolean): Promise<DeliveryRecord[]> {
    const payload = {
      event: "lead.accepted",
      lead: leadToArray(lead),
      route: decisionToArray(decision),
    };
    const body = JSON.stringify(payload);

    if (!decision.matched || decision.destinations.length === 0) {
      return [
        {
          at: new Date().toISOString(),
          lead_id: lead.id,
          rule: decision.ruleName,
          url: null,
          status: "skipped",
          http_code: null,
          dry_run: dryRun,
          error: "no_matching_route",
        },
      ];
    }

    const results: DeliveryRecord[] = [];
    for (const url of decision.destinations) {
      if (dryRun) {
        results.push({
          at: new Date().toISOString(),
          lead_id: lead.id,
          rule: decision.ruleName,
          url,
          status: "dry_run",
          http_code: null,
          dry_run: true,
          error: null,
        });
        continue;
      }

      results.push(await this.post(url, body, lead.id, decision.ruleName));
    }

    return results;
  }

  private async post(url: string, body: string, leadId: string, rule: string): Promise<DeliveryRecord> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": "LeadRoute/1.0",
      "X-LeadRoute-Event": "lead.accepted",
      "X-LeadRoute-Lead-Id": leadId,
    };

    if (this.signer.enabled()) {
      headers[this.signer.headerName()] = this.signer.sign(body);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutSeconds * 1000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers,
        body,
        signal: controller.signal,
        redirect: "manual",
      });

      const httpCode = response.status;
      const ok = httpCode >= 200 && httpCode < 300;
      let snippet: string | null = null;
      try {
        const text = await response.text();
        snippet = text.slice(0, 200);
      } catch {
        snippet = null;
      }

      return {
        at: new Date().toISOString(),
        lead_id: leadId,
        rule,
        url,
        status: ok ? "delivered" : "failed",
        http_code: httpCode,
        dry_run: false,
        error: ok ? null : `http_${httpCode}`,
        response_snippet: snippet,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "fetch_error";
      return {
        at: new Date().toISOString(),
        lead_id: leadId,
        rule,
        url,
        status: "error",
        http_code: null,
        dry_run: false,
        error: message,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
