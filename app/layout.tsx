import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadRoute",
  description: "Spam-safe lead intake that routes qualified leads to CRM webhooks.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=IBM+Plex+Mono:wght@400;500&family=Source+Sans+3:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <div className="wrap">
          <nav className="nav">
            <Link className="brand" href="/">
              LeadRoute
            </Link>
            <div className="nav-links">
              <Link href="/admin">Console</Link>
              <Link href="/health">Health</Link>
              <Link href="/openapi.yaml">OpenAPI</Link>
              <Link href="/api/health">API health</Link>
            </div>
          </nav>
          {children}
          <footer className="footer">
            Spam-safe lead intake for marketing ops · MIT · @darhaiderimam
          </footer>
        </div>
      </body>
    </html>
  );
}
