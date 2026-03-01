# Orka

DSGVO-konforme KI-Chatbot-Builder SaaS-Plattform für den DACH-Raum. Ermöglicht nicht-technischen Nutzern, in unter 10 Minuten einen KI-Chatbot zu erstellen und auf ihrer Website einzubetten.

## Features

- **Knowledge Ingestion** — Websites crawlen, PDFs hochladen, FAQs manuell pflegen
- **KI-Chat** — RAG-basierter Chat mit Mistral AI, Streaming-Antworten
- **Embeddable Widget** — Einfach per Script-Tag oder iFrame einbetten
- **Dashboard** — Bots verwalten, Konversationen einsehen, Analytics
- **DSGVO-konform** — Alle Daten in der EU (Neon Frankfurt, R2 EU, Upstash EU)
- **Mehrsprachig** — Deutsch (Standard) + Englisch

## Tech Stack

| Layer | Technologie |
|---|---|
| Framework | Next.js 15 (App Router), TypeScript strict |
| Styling | Tailwind CSS 4, shadcn/ui |
| Datenbank | Neon PostgreSQL (eu-central-1), Drizzle ORM |
| Vector Store | pgvector (1024 Dimensionen, HNSW-Index) |
| Auth | Better Auth (self-hosted, Drizzle Adapter) |
| LLM | Mistral AI via Vercel AI SDK |
| Embeddings | Mistral `mistral-embed` (1024d) |
| Jobs | Trigger.dev v3 (EU Cloud) |
| Payments | Stripe (Checkout, Webhooks, Portal) |
| i18n | next-intl (DE + EN) |
| Storage | Cloudflare R2 (EU) |
| Rate Limiting | Upstash Redis (EU) |
| Email | Resend |

## Voraussetzungen

- Node.js 22+
- pnpm 10+
- Docker (für lokales Crawl4AI)

## Setup

1. **Repository klonen und Dependencies installieren:**

```bash
git clone <repo-url>
cd orka
pnpm install
```

2. **Umgebungsvariablen konfigurieren:**

```bash
cp .env.example .env.local
```

Öffne `.env.local` und trage deine Werte ein. Siehe `.env.example` für Beschreibungen aller Variablen.

3. **Datenbank-Schema pushen:**

```bash
pnpm db:push
```

4. **Crawl4AI starten (optional, für Web-Crawling):**

```bash
docker compose up crawl4ai
```

5. **Entwicklungsserver starten:**

```bash
pnpm dev
```

Die App ist unter [http://localhost:3000](http://localhost:3000) erreichbar.

## Scripts

| Befehl | Beschreibung |
|---|---|
| `pnpm dev` | Entwicklungsserver (Turbopack) |
| `pnpm build` | Production Build |
| `pnpm start` | Production Server starten |
| `pnpm lint` | ESLint ausführen |
| `pnpm test` | Vitest Tests ausführen |
| `pnpm db:generate` | Drizzle Migrationen generieren |
| `pnpm db:push` | Schema direkt auf DB pushen |
| `pnpm db:studio` | Drizzle Studio (DB-Browser) |
| `pnpm trigger:dev` | Trigger.dev Dev-Server |

## Projektstruktur

```
src/
├── app/                  # Next.js App Router
│   ├── [locale]/         # i18n Routen (DE/EN)
│   │   ├── (marketing)/  # Landing Page, Legal
│   │   └── (dashboard)/  # Dashboard (auth-geschützt)
│   ├── api/              # API Routes
│   └── chat/[slug]/      # Öffentliche Chat-Seite
├── components/           # React Komponenten
│   ├── chat/             # Chat Widget
│   ├── dashboard/        # Dashboard UI
│   └── ui/               # shadcn/ui Basis-Komponenten
├── db/                   # Drizzle Schema & Migrationen
├── i18n/                 # Internationalisierung
├── lib/                  # Shared Utilities
│   ├── ai/               # RAG, Chunking, Embeddings
│   ├── crawl/            # Crawl4AI Integration
│   └── stripe/           # Stripe Integration
└── trigger/              # Trigger.dev Jobs
```

## Lizenz

Proprietary. Alle Rechte vorbehalten.
