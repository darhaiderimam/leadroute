import fs from "node:fs";
import { BUNDLED_ROUTES } from "./bundled";
import type { RouteDecision, RouteRule } from "./types";

export class RouteMatcher {
  private readonly rules: RouteRule[];

  constructor(routesFile?: string) {
    this.rules = routesFile ? loadRulesFromFileOrBundle(routesFile) : normalizeRules(BUNDLED_ROUTES);
  }

  match(source: string, campaign: string | null): RouteDecision {
    const normalizedSource = source.trim().toLowerCase();
    const normalizedCampaign = campaign !== null ? campaign.trim().toLowerCase() : "";

    for (const rule of this.rules) {
      const sourcePattern = String(rule.match.source ?? "*").toLowerCase();
      const campaignPattern =
        "campaign" in rule.match ? String(rule.match.campaign).toLowerCase() : null;

      if (!globMatch(sourcePattern, normalizedSource)) continue;
      if (campaignPattern !== null && !globMatch(campaignPattern, normalizedCampaign)) continue;

      return {
        matched: true,
        ruleName: rule.name,
        destinations: rule.destinations,
        source: normalizedSource,
        campaign: normalizedCampaign !== "" ? normalizedCampaign : null,
      };
    }

    return {
      matched: false,
      ruleName: "none",
      destinations: [],
      source: normalizedSource,
      campaign: normalizedCampaign !== "" ? normalizedCampaign : null,
    };
  }

  getRules(): RouteRule[] {
    return this.rules;
  }
}

export function decisionToArray(decision: RouteDecision): Record<string, unknown> {
  return {
    matched: decision.matched,
    rule: decision.ruleName,
    destinations: decision.destinations,
    source: decision.source,
    campaign: decision.campaign,
  };
}

function loadRulesFromFileOrBundle(routesFile: string): RouteRule[] {
  try {
    if (fs.existsSync(routesFile)) {
      const raw = JSON.parse(fs.readFileSync(routesFile, "utf8")) as unknown;
      return normalizeRules(raw);
    }
  } catch {
    /* fall through to bundled */
  }
  return normalizeRules(BUNDLED_ROUTES);
}

function normalizeRules(raw: unknown): RouteRule[] {
  if (!Array.isArray(raw)) {
    return normalizeRules(BUNDLED_ROUTES);
  }

  const rules: RouteRule[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const name = String(row.name ?? "unnamed");
    const matchRaw =
      row.match && typeof row.match === "object" && !Array.isArray(row.match)
        ? (row.match as Record<string, unknown>)
        : { source: "*" };
    const match: Record<string, string> = {};
    for (const [k, v] of Object.entries(matchRaw)) {
      match[k] = String(v);
    }

    const destinations: string[] = [];
    for (const url of (row.destinations as unknown[]) ?? []) {
      const trimmed = String(url).trim();
      if (trimmed) destinations.push(trimmed);
    }

    rules.push({ name, match, destinations });
  }

  return rules.length > 0 ? rules : normalizeRules(BUNDLED_ROUTES);
}

function globMatch(pattern: string, value: string): boolean {
  if (pattern === "*") return true;
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  const regex = new RegExp(`^${escaped}$`, "i");
  return regex.test(value);
}
