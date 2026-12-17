import { randomBytes } from "node:crypto";
import type { Lead, LeadInput } from "./types";

function nullableString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed === "" ? null : trimmed;
}

export function leadFromInput(input: LeadInput): Lead {
  const utm: Record<string, string> = {};

  for (const [key, value] of Object.entries(input)) {
    if (key.startsWith("utm_") && (typeof value === "string" || typeof value === "number" || typeof value === "boolean")) {
      utm[key] = String(value).trim();
    }
  }

  if (input.utm && typeof input.utm === "object" && !Array.isArray(input.utm)) {
    for (const [key, value] of Object.entries(input.utm as Record<string, unknown>)) {
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
        const normalized = key.startsWith("utm_") ? key : `utm_${key}`;
        utm[normalized] = String(value).trim();
      }
    }
  }

  const metadata =
    input.metadata && typeof input.metadata === "object" && !Array.isArray(input.metadata)
      ? (input.metadata as Record<string, unknown>)
      : {};

  return {
    id: randomBytes(8).toString("hex"),
    name: String(input.name ?? "").trim(),
    email: String(input.email ?? "").trim().toLowerCase(),
    phone: nullableString(input.phone),
    source: String(input.source ?? "").trim().toLowerCase(),
    campaign: nullableString(input.campaign),
    utm,
    message: nullableString(input.message),
    metadata,
    receivedAt: new Date().toISOString(),
  };
}

export function leadToArray(lead: Lead): Record<string, unknown> {
  return {
    id: lead.id,
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    source: lead.source,
    campaign: lead.campaign,
    utm: lead.utm,
    message: lead.message,
    metadata: lead.metadata,
    received_at: lead.receivedAt,
  };
}
