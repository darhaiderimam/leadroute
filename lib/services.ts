import { BUNDLED_DISPOSABLE_DOMAINS } from "./bundled";
import { appConfig } from "./config";
import { DeliveryLogger } from "./DeliveryLogger";
import { LeadIntake } from "./LeadIntake";
import { LeadValidator } from "./LeadValidator";
import { dataPath, storagePath } from "./paths";
import { RouteMatcher } from "./RouteMatcher";
import { SpamProtection } from "./SpamProtection";
import { HmacSigner, WebhookClient } from "./WebhookClient";
import { redisPing } from "./redis";
import fs from "node:fs";

let cached: {
  intake: LeadIntake;
  router: RouteMatcher;
  logger: DeliveryLogger;
} | null = null;

function onVercel(): boolean {
  return Boolean(process.env.VERCEL);
}

export function getServices() {
  if (cached) return cached;

  const preferMemory = onVercel() || !appConfig.redisHost();

  const spam = new SpamProtection({
    disposableListPath: dataPath("disposable-domains.txt"),
    rateLimitDir: storagePath("rate-limit"),
    fingerprintDir: storagePath("fingerprints"),
    rateLimit: appConfig.rateLimit(),
    rateWindow: appConfig.rateWindow(),
    duplicateWindow: appConfig.duplicateWindow(),
    preferMemory,
    bundledDisposableDomains: BUNDLED_DISPOSABLE_DOMAINS,
  });

  // Prefer bundled routes on Vercel; still allow file override locally.
  const router = new RouteMatcher(onVercel() ? undefined : appConfig.routesFile());
  const logger = new DeliveryLogger(storagePath("logs", "deliveries.jsonl"));
  const intake = new LeadIntake(
    new LeadValidator(),
    spam,
    router,
    new WebhookClient(new HmacSigner(appConfig.webhookHmacSecret())),
    logger,
    appConfig.dryRun(),
  );

  cached = { intake, router, logger };
  return cached;
}

/** Reset service cache (tests). */
export function resetServices(): void {
  cached = null;
}

export async function healthPayload() {
  const { router } = getServices();
  const logsDir = storagePath("logs");
  const logsWritable = (() => {
    try {
      fs.mkdirSync(logsDir, { recursive: true });
      fs.accessSync(logsDir, fs.constants.W_OK);
      return true;
    } catch {
      return onVercel(); // /tmp may still work after first write path
    }
  })();

  const redisConfigured = Boolean(appConfig.redisHost());
  const redisConnected = redisConfigured ? await redisPing() : false;

  return {
    status: logsWritable || onVercel() ? "ok" : "degraded",
    service: "leadroute",
    time: new Date().toISOString(),
    dry_run: appConfig.dryRun(),
    redis: {
      configured: redisConfigured,
      connected: redisConnected,
    },
    storage: {
      logs_writable: logsWritable,
      mode: onVercel() ? "tmp+memory" : "disk",
    },
    routes: router.getRules().length,
  };
}

export function clientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "0.0.0.0";
  }
  return headers.get("x-real-ip") || "0.0.0.0";
}
