export type LeadInput = Record<string, unknown>;

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  source: string;
  campaign: string | null;
  utm: Record<string, string>;
  message: string | null;
  metadata: Record<string, unknown>;
  receivedAt: string;
}

export interface RouteRule {
  name: string;
  match: Record<string, string>;
  destinations: string[];
}

export interface RouteDecision {
  matched: boolean;
  ruleName: string;
  destinations: string[];
  source: string | null;
  campaign: string | null;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  reset: number;
  backend: string;
}

export interface DeliveryRecord {
  at: string;
  lead_id: string;
  rule: string;
  url: string | null;
  status: string;
  http_code: number | null;
  dry_run: boolean;
  error: string | null;
  response_snippet?: string | null;
}

export interface IntakeResult {
  ok: boolean;
  status: number;
  body: Record<string, unknown>;
  headers: Record<string, string>;
}
