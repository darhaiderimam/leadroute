import { healthPayload } from "@/lib/services";

export const dynamic = "force-dynamic";

export default async function HealthPage() {
  const health = await healthPayload();

  return (
    <section className="section">
      <h2>Health</h2>
      <p className="lead">Service probe for LeadRoute storage, Redis, and route config.</p>
      <div className="panel">
        <p>
          Status:{" "}
          <span className={`badge ${health.status === "ok" ? "ok" : "warn"}`}>{health.status}</span>
        </p>
        <pre className="mono">{JSON.stringify(health, null, 2)}</pre>
      </div>
    </section>
  );
}
