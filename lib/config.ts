import { resolveFromRoot } from "./paths";

function env(key: string, fallback?: string): string | undefined {
  const value = process.env[key];
  if (value === undefined || value === "") {
    return fallback;
  }
  return value;
}

export function envInt(key: string, fallback: number): number {
  const value = env(key);
  if (value === undefined) return fallback;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

export function envBool(key: string, fallback = false): boolean {
  const value = env(key);
  if (value === undefined) return fallback;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

function pathIsAbsolute(p: string): boolean {
  return p.startsWith("/") || /^[A-Za-z]:[\\/]/.test(p);
}

export function resolveRoutesFile(): string {
  const rel = env("ROUTES_FILE", "config/routes.json") ?? "config/routes.json";
  if (pathIsAbsolute(rel)) return rel;
  return resolveFromRoot(...rel.split(/[/\\]/));
}

function defaultAppUrl(): string {
  // Prefer the stable production host over a per-deployment preview URL.
  const production = env("VERCEL_PROJECT_PRODUCTION_URL");
  if (production) {
    const host = production.replace(/^https?:\/\//, "");
    return `https://${host}`;
  }
  const vercel = env("VERCEL_URL");
  if (vercel) {
    const host = vercel.replace(/^https?:\/\//, "");
    return `https://${host}`;
  }
  return "http://localhost:8093";
}

export const appConfig = {
  appName: () => env("APP_NAME", "LeadRoute") ?? "LeadRoute",
  appUrl: () => env("APP_URL") ?? defaultAppUrl(),
  dryRun: () => envBool("DRY_RUN", true),
  rateLimit: () => envInt("RATE_LIMIT", 60),
  rateWindow: () => envInt("RATE_WINDOW", 60),
  duplicateWindow: () => envInt("DUPLICATE_WINDOW", 300),
  webhookHmacSecret: () => env("WEBHOOK_HMAC_SECRET", "") ?? "",
  redisHost: () => env("REDIS_HOST"),
  redisPort: () => envInt("REDIS_PORT", 6379),
  redisPrefix: () => env("REDIS_PREFIX", "leadroute:") ?? "leadroute:",
  routesFile: () => resolveRoutesFile(),
};
