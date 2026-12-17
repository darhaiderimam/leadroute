import { leadFromInput } from "./lead";
import type { DeliveryLogger } from "./DeliveryLogger";
import type { LeadValidator } from "./LeadValidator";
import type { RouteMatcher } from "./RouteMatcher";
import type { SpamProtection } from "./SpamProtection";
import type { IntakeResult, LeadInput } from "./types";
import type { WebhookClient } from "./WebhookClient";

export class LeadIntake {
  constructor(
    private readonly validator: LeadValidator,
    private readonly spam: SpamProtection,
    private readonly router: RouteMatcher,
    private readonly webhooks: WebhookClient,
    private readonly logger: DeliveryLogger,
    private readonly dryRun: boolean,
  ) {}

  async process(input: LeadInput, clientIp: string): Promise<IntakeResult> {
    const headers: Record<string, string> = {};

    if (this.spam.honeypot.isFilled(input)) {
      return {
        ok: false,
        status: 422,
        body: { error: "Rejected", reason: "spam_honeypot" },
        headers,
      };
    }

    const rate = await this.spam.rateLimiter.hit(`ip:${clientIp}`);
    headers["X-RateLimit-Limit"] = String(rate.limit);
    headers["X-RateLimit-Remaining"] = String(rate.remaining);
    headers["X-RateLimit-Reset"] = String(rate.reset);

    if (!rate.allowed) {
      headers["Retry-After"] = String(rate.reset);
      return {
        ok: false,
        status: 429,
        body: { error: "Too many requests", retry_after: rate.reset },
        headers,
      };
    }

    const errors = this.validator.validate(input);
    if (errors.length > 0) {
      return {
        ok: false,
        status: 422,
        body: { error: "Validation failed", details: errors },
        headers,
      };
    }

    const lead = leadFromInput(input);

    if (this.spam.disposable.isBlocked(lead.email)) {
      return {
        ok: false,
        status: 422,
        body: { error: "Rejected", reason: "disposable_email" },
        headers,
      };
    }

    if (await this.spam.duplicates.isDuplicate(lead.email, lead.campaign)) {
      return {
        ok: false,
        status: 409,
        body: { error: "Duplicate lead", reason: "fingerprint_window" },
        headers,
      };
    }

    const decision = this.router.match(lead.source, lead.campaign);
    const deliveries = await this.webhooks.deliver(lead, decision, this.dryRun);
    for (const delivery of deliveries) {
      this.logger.append(delivery);
    }

    await this.spam.duplicates.remember(lead.email, lead.campaign);

    return {
      ok: true,
      status: 202,
      body: {
        accepted: true,
        lead_id: lead.id,
        dry_run: this.dryRun,
        route: {
          name: decision.ruleName,
          matched: decision.matched,
          destinations: decision.destinations,
        },
        deliveries: deliveries.map((d) => ({
          url: d.url,
          status: d.status,
          http_code: d.http_code,
          dry_run: d.dry_run,
        })),
      },
      headers,
    };
  }
}
