# LeadRoute

[![CI](https://github.com/darhaiderimam/leadroute/actions/workflows/ci.yml/badge.svg)](https://github.com/darhaiderimam/leadroute/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ed?logo=docker&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-black?logo=vercel&logoColor=white)](https://leadroute-two.vercel.app/)

Spam-safe lead intake for **marketing ops** — not a generic form builder. Accept leads once, filter junk, match routing rules, and fan out to CRM/webhook destinations.

## Live demo

**https://leadroute-two.vercel.app/**

![LeadRoute screenshot](docs/screenshot.png)

## Features

- **POST `/api/leads`** with name, email, phone, source, campaign, `utm_*`, message, metadata
- **Spam layers**: honeypot, Redis rate limit (file/memory fallback via ioredis), disposable email blocklist, duplicate fingerprint (email + campaign window)
- **Routing rules** in `config/routes.json` — match by source/campaign globs, multiple destinations
- **Dry-run mode** logs deliveries without calling webhooks
- **JSONL delivery log** under `storage/logs/`
- **Optional HMAC** header `X-LeadRoute-Signature` on outbound webhooks
- **Console UI** to paste a test lead, inspect the route decision, and review recent deliveries
- **Health** page + `GET /api/health`, OpenAPI at `/openapi.yaml`
- **No database** — file storage + optional Redis for a simple Docker demo

## Deploy on Vercel

Import this GitHub repo in Vercel. Framework: **Next.js** (auto-detected). Build: `npm run build`. Leave `REDIS_HOST` unset unless you attach a Redis provider — spam limits fall back to memory/file.

## Quick start

```bash
git clone https://github.com/darhaiderimam/leadroute.git
cd leadroute
cp .env.example .env
docker compose up --build
```

Open **http://localhost:8093** (console at `/admin`, health at `/health`).

### Local (without Docker)

```bash
cp .env.example .env
npm install
npm run dev
```

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | App, Redis, and storage status |
| POST | `/api/leads` | Accept and route a lead |
| GET | `/openapi.yaml` | OpenAPI 3 specification |

Example:

```bash
curl -X POST http://localhost:8093/api/leads \
  -H "Content-Type: application/json" \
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
  }'
```

Responses include `X-RateLimit-*` headers. Exceeding the limit returns `429` with `Retry-After`.

Set `DRY_RUN=0` in `.env` to enable live webhook delivery. With `WEBHOOK_HMAC_SECRET` set, outbound posts include `X-LeadRoute-Signature: sha256=...`.

## Architecture

```mermaid
flowchart LR
  A[Lead source] --> B[Next.js :8093]
  B --> C[Spam layers]
  C --> D[Route matcher]
  D --> E[Webhook fan-out]
  B --> F[(Redis optional)]
  E --> G[JSONL delivery log]
```

Spam layers (in order):

1. Honeypot field `website_url`
2. Rate limit per IP (Redis → file/memory fallback)
3. Field validation
4. Disposable email domain blocklist (`data/disposable-domains.txt`)
5. Duplicate fingerprint for email + campaign within `DUPLICATE_WINDOW`

## Routing

Edit `config/routes.json` (or point `ROUTES_FILE` at another JSON file):

```json
[
  {
    "name": "paid-search",
    "match": { "source": "google", "campaign": "brand-*" },
    "destinations": ["https://crm.example/hooks/leads"]
  }
]
```

First matching rule wins. Use `*` globs. Multiple destinations are all called (or dry-run logged).

## Run the tests

```bash
npm install
npm test
```

Or via Docker:

```bash
docker compose run --rm --entrypoint npm app test
```

## Project layout

```
app/              Next.js App Router pages + API routes
lib/              LeadValidator, SpamProtection, RouteMatcher, WebhookClient, DeliveryLogger
config/           routes.json
data/             disposable-domains.txt
storage/          JSONL logs, rate-limit, fingerprints
tests/            Vitest suite
openapi.yaml
Dockerfile
docker-compose.yml
```

## License

MIT © Imam Haider ([@darhaiderimam](https://github.com/darhaiderimam))
