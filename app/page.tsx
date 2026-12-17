import Link from "next/link";
import { appConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const dryRun = appConfig.dryRun();
  const appUrl = appConfig.appUrl();

  return (
    <>
      <section className="hero">
        <h1>LeadRoute</h1>
        <p>
          Spam-safe lead intake that routes qualified leads to your CRM and webhook destinations —
          built for marketing ops, not generic form building.
        </p>
        <div className="cta-row">
          <Link className="btn" href="/admin">
            Open console
          </Link>
          <Link className="btn secondary" href="/openapi.yaml">
            Read the API
          </Link>
        </div>
      </section>

      <section className="section">
        <h2>How it works</h2>
        <p className="lead">
          POST a lead once. LeadRoute scores spam layers, picks a route from your rules, and fans out
          to one or more destinations.
        </p>
        <div className="grid-2">
          <div className="panel">
            <h3>Spam layers</h3>
            <ul>
              <li>
                Honeypot field (<code>website_url</code>)
              </li>
              <li>Redis rate limit (file/memory fallback)</li>
              <li>Disposable email domain blocklist</li>
              <li>Duplicate fingerprint (email + campaign window)</li>
            </ul>
          </div>
          <div className="panel">
            <h3>Routing</h3>
            <ul>
              <li>
                Rules in <code>config/routes.json</code>
              </li>
              <li>
                Match by <code>source</code> / <code>campaign</code> globs
              </li>
              <li>Multiple webhook destinations per rule</li>
              <li>
                Dry-run mode{" "}
                {dryRun ? (
                  <span className="badge warn">ON</span>
                ) : (
                  <span className="badge ok">OFF</span>
                )}
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>Quick curl</h2>
        <p className="lead">
          Hit <code>POST /api/leads</code> on {appUrl}.
        </p>
        <div className="panel">
          <pre className="mono">{`curl -X POST ${appUrl}/api/leads \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Alex Rivera",
    "email": "alex@example.com",
    "phone": "+15551234567",
    "source": "google",
    "campaign": "brand-q1",
    "utm_source": "google",
    "utm_medium": "cpc",
    "message": "Interested in a demo",
    "metadata": {"landing": "/pricing"}
  }'`}</pre>
        </div>
      </section>
    </>
  );
}
