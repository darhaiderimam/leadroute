"use client";

import { useState } from "react";
import type { DeliveryRecord, IntakeResult, RouteRule } from "@/lib/types";

const DEFAULT_FORM = {
  name: "Alex Rivera",
  email: "alex@example.com",
  phone: "+15551234567",
  source: "google",
  campaign: "brand-q1",
  utm_source: "google",
  utm_medium: "cpc",
  utm_campaign: "brand-q1",
  message: "Interested in a demo",
  website_url: "",
};

type FormState = typeof DEFAULT_FORM;

export function AdminConsole({
  rules,
  initialDeliveries,
  dryRun,
}: {
  rules: RouteRule[];
  initialDeliveries: DeliveryRecord[];
  dryRun: boolean;
}) {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [result, setResult] = useState<IntakeResult | null>(null);
  const [deliveries, setDeliveries] = useState(initialDeliveries);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json().catch(() => null)) as {
        result?: IntakeResult;
        deliveries?: DeliveryRecord[];
        error?: string;
        message?: string;
      } | null;
      if (!res.ok || !data?.result) {
        setError(
          data?.error ||
            data?.message ||
            `Request failed (HTTP ${res.status}). Check server logs.`
        );
        return;
      }
      setResult(data.result);
      if (data.deliveries) setDeliveries(data.deliveries);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="section">
      <h2>Console</h2>
      <p className="lead">
        Paste a test lead, inspect the route decision, and review recent deliveries. Dry-run is{" "}
        {dryRun ? (
          <strong>enabled</strong>
        ) : (
          <strong>disabled</strong>
        )}{" "}
        ({dryRun ? "logs only" : "live webhooks"}).
      </p>

      {error && (
        <div className="flash err">
          <strong>Error</strong>
          <div style={{ marginTop: "0.4rem" }}>{error}</div>
        </div>
      )}

      {result && (
        <div className={`flash ${result.ok ? "ok" : "err"}`}>
          <strong>{result.ok ? "Accepted" : "Rejected"}</strong>
          {" · "}HTTP {result.status}
          <div className="mono" style={{ marginTop: "0.6rem" }}>
            {JSON.stringify(result.body, null, 2)}
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="panel">
          <h3>Test lead</h3>
          <form onSubmit={onSubmit}>
            {(
              [
                ["name", "Name"],
                ["email", "Email"],
                ["phone", "Phone"],
                ["source", "Source"],
                ["campaign", "Campaign"],
                ["utm_source", "utm_source"],
                ["utm_medium", "utm_medium"],
                ["utm_campaign", "utm_campaign"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label htmlFor={key}>{label}</label>
                <input
                  id={key}
                  name={key}
                  type={key === "email" ? "email" : "text"}
                  required={key === "name" || key === "email" || key === "source"}
                  value={form[key]}
                  onChange={(e) => update(key, e.target.value)}
                />
              </div>
            ))}

            <label htmlFor="message">Message</label>
            <textarea
              id="message"
              name="message"
              value={form.message}
              onChange={(e) => update("message", e.target.value)}
            />

            <div className="hp" aria-hidden="true">
              <label htmlFor="website_url">Website</label>
              <input
                id="website_url"
                name="website_url"
                tabIndex={-1}
                autoComplete="off"
                value={form.website_url}
                onChange={(e) => update("website_url", e.target.value)}
              />
            </div>

            <p style={{ marginTop: "1rem" }}>
              <button className="btn" type="submit" disabled={pending}>
                {pending ? "Routing…" : "Route this lead"}
              </button>
            </p>
          </form>
        </div>

        <div>
          <div className="panel" style={{ marginBottom: "1rem" }}>
            <h3>Route rules</h3>
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Match</th>
                  <th>Destinations</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((rule) => (
                  <tr key={rule.name}>
                    <td>{rule.name}</td>
                    <td className="mono">{JSON.stringify(rule.match)}</td>
                    <td className="mono">{rule.destinations.join("\n")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="panel">
            <h3>Last deliveries</h3>
            {deliveries.length === 0 ? (
              <p className="muted">No deliveries logged yet.</p>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Lead</th>
                    <th>Rule</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.map((row, i) => {
                    const status = String(row.status ?? "");
                    const badge =
                      status === "delivered" || status === "dry_run"
                        ? "ok"
                        : status === "failed" || status === "error"
                          ? "danger"
                          : "warn";
                    return (
                      <tr key={`${row.lead_id}-${row.at}-${i}`}>
                        <td className="mono">{String(row.at ?? "")}</td>
                        <td className="mono">{String(row.lead_id ?? "")}</td>
                        <td>{String(row.rule ?? "")}</td>
                        <td>
                          <span className={`badge ${badge}`}>{status}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
