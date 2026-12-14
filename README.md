# Incepto Scholars (ISLMS)

**Incepto Scholars** (`incepto_scholars`) is a Domain-Driven Design (DDD) **Lightweight Modular Monolith** Learning Management System (LMS) designed to run inside Docker containers on a custom Milesweb VPS.

It combines a fast public marketing & custom CMS site, a student portal (`/scholars/*`), and an admin & mentor portal (`/admin/*`) — centered around **PDF and structured data uploads** (explicitly **no video streaming**), Calendly scheduling, and transactional email automation.

> **Engineering Specs & AI Agent Guardrails:** See [`SPECS.md`](./SPECS.md) → [`agents/specs.md`](./agents/specs.md) and [`AGENTS.md`](./AGENTS.md) before making any changes.

---

## Key Capabilities & Surfaces

- **Marketing & Custom CMS (`/`)**: Server-rendered marketing pages and custom CMS content built with Next.js 16 (RSC + ISR/SSR) and backed by NestJS.
- **Scholar Portal (`/scholars/*`)**: Authenticated student dashboard for learning resources, PDF/data uploads & downloads, and Calendly booking integration.
- **Admin & Mentor Portal (`/admin/*`)**: Role-gated operations dashboard for managing CMS content, cohorts/scholars, uploaded materials, and reporting views.
- **Document & Data-Centric LMS**: Secure PDF and structured data upload/download pipelines behind a swappable `StoragePort` (local VPS disk by default, S3-compatible ready) — **no video streaming infrastructure**.
- **PostgreSQL-First Operations**: Single relational datastore (PostgreSQL 18 + Drizzle ORM) powering both domain persistence and `pg-boss` background job queues (no Redis required).

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Monorepo** | Bun workspaces + Turborepo |
| **Language** | TypeScript 6.x (`strict`) |
| **Frontend** | Next.js 16 (RSC + ISR/SSR), Tailwind CSS, shadcn/ui |
| **State Management** | TanStack Query v5 (server), Zustand (UI), React Hook Form + Zod (forms), `nuqs` (URL) |
| **Backend** | NestJS (Lightweight Modular Monolith, DDD) |
| **Authentication & RBAC** | Better Auth — same-site `httpOnly` cookie sessions, mandatory `admin` TOTP 2FA (`twoFactor`), roles: `student \| mentor \| admin` + per-module cohort/ownership scoping |
| **Database & ORM** | PostgreSQL 18 + Drizzle ORM (schema + SQL migrations) |
| **CMS** | Custom CMS built with Next.js 16 and NestJS |
| **Email** | Zoho Mail (human inbox) + Resend & React Email (transactional outbound) |
| **Scheduling** | Calendly (student-facing booking page) |
| **Background Queue** | `pg-boss` (PostgreSQL-backed, no Redis) |
| **File Storage** | Port/Adapter (`StoragePort`) — local VPS disk volume (default), S3-compatible (swappable) |
| **Spam & Bot Protection** | Cloudflare Turnstile (public forms & auth flows) |
| **Linting, Formatting & Hooks** | Biome + Lefthook (`commitlint` Conventional Commits + branch protection) |
| **Testing** | Vitest, Testcontainers, Supertest, MSW, Playwright |
| **Containerization** | Docker (multi-stage non-root builds) + Docker Compose + Caddy/Nginx reverse proxy |
| **CI/CD & Hosting** | GitHub Actions → Milesweb VPS (Docker Compose via SSH) |

---

## Monorepo Structure

```text
incepto_scholars/
├── apps/
│   ├── web/                # Next.js 16 — marketing site (RSC/ISR) + /scholars/* + /admin/*
│   └── api/                # NestJS — Lightweight Modular Monolith (DDD)
├── packages/
│   ├── ui/                 # shadcn/ui components + Canvas rosette module
│   ├── db/                 # Drizzle ORM schema + migrations (source of truth for ERD)
│   ├── contracts/          # Zod DTOs shared between web and api
│   ├── emails/             # React Email .tsx templates
│   └── config/             # Shared tsconfig, Biome lint/format config, Zod env schema
├── agents/                 # Centralized AI Agent system (orchestrator, specs, design, memory, sub-agents)
│   ├── AGENTS.md           # Master AI orchestrator routing + mandatory workflow
│   ├── specs.md            # Canonical developer specs, guardrails, ADRs, architecture diagrams
│   ├── project.index.json  # AI persistent memory cache
│   ├── design/             # Brand tokens, pen.dev UI/UX design tool reference
│   ├── sub-agents/         # Specialized agents (code review, dev assist, quality, doc)
│   └── test/               # Test guidelines, mocking, refactoring, test agent
├── AGENTS.md               # Root auto-discovered AI agent entrypoint shim
├── SPECS.md                # Root pointer stub → agents/specs.md
└── README.md               # Project overview, tech stack, and architecture
```

> The workspace is in early scaffolding: the web homepage is a placeholder and the API has no business routes or authentication yet. Do not deploy the scaffold as the finished product. Remaining packages and extended agent directories will be added when needed.

### Local development

Use Bun 1.4.2 and Node.js 22.12 or newer (Node 24 recommended):

```sh
bun install
cp .env.example .env
bun run dev
```

The web development server uses port 3000 and the API uses `API_PORT` (3001 in the example). `SITE_URL` must be an absolute HTTP(S) URL; set it for the target environment when building, and rebuild if it changes. Both apps validate their required settings at startup; never commit `.env` or secrets. Run `bun run lint`, `bun run typecheck`, `bun run test`, `bun run test:integration`, `bun run test:e2e`, and `bun run build` for the currently available checks. Integration and end-to-end suites cover the current scaffold and will expand alongside implemented features and approved dependencies.

### Local Docker Compose

From the repository root, copy the environment template and start the local foundation stack:

```sh
cp .env.example .env
docker compose up --build -d
```

The stack uses these container names:

- `incepto-web` — Next.js on host port `3000`
- `incepto-api` — NestJS on host port `3001`
- `incepto-db` — PostgreSQL 18 on the private Compose network

Stop the stack with `docker compose down`. PostgreSQL data and local upload storage are retained in the `pg_data` and `uploads_data` named volumes.

Health endpoints:

- Web: `http://localhost:3000/`
- API: `http://localhost:3001/health`
- Database: use `docker exec incepto-db pg_isready -U incepto -d incepto`

### Local Phase 1 demo

The first vertical slice includes public marketing routes, one unified login,
and role-specific landing shells. Local demo accounts use one shared password:

| Role | Email | Password |
|---|---|---|
| Student | `student@incepto.local` | `InceptoDemo123!` |
| Mentor | `mentor@incepto.local` | `InceptoDemo123!` |
| Admin | `admin@incepto.local` | `InceptoDemo123!` |

Before seeding, provide a local `.env` and apply the existing auth migration
with the human-approved database workflow:

```sh
cp .env.example .env
cd packages/db
bun --env-file=../../.env run db:migrate
cd ../..
bun run seed:local
```

Start the app directly:

```sh
bun run dev
```

Open `http://localhost:3000/` for marketing pages and
`http://localhost:3000/login` for demo login. The admin account must complete
TOTP setup and verification before `/admin` access. This local setup does not
enable public registration or Nginx/Caddy reverse-proxy configuration.

---

## System Architecture

### Runtime & Deployment Topology (Milesweb VPS)

```mermaid
flowchart TD
    subgraph Client["Clients / Browsers"]
        MKT["Marketing & CMS (RSC/ISR)"]
        STU["Scholar Dashboard (/scholars/*)"]
        ADM["Admin & Mentor Portal (/admin/*)"]
    end

    subgraph VPS["Milesweb VPS (Docker Compose)"]
        PROXY["Reverse Proxy (Caddy / Nginx + Auto-TLS)"]
        WEB["apps/web — Next.js 16 (non-root)"]
        API["apps/api — NestJS Modular Monolith (non-root)"]
        DB[("PostgreSQL 18 + pg-boss (pg_data volume)")]
        DISK[("Private Upload Storage (uploads_data volume)")]
    end

    subgraph External["External Services"]
        RESEND["Resend + React Email (Transactional)"]
        ZOHO["Zoho Mail (Human Inbox)"]
        CAL["Calendly (Booking)"]
        CF["Cloudflare Turnstile (Bot Protection)"]
        S3["S3-Compatible Storage (Optional Swappable)"]
    end

    Client --> PROXY
    PROXY --> WEB
    PROXY --> API
    WEB --> API
    API --> DB
    API --> DISK
    API -. "Swappable StoragePort" .-> S3
    API --> RESEND
    Client --> CAL
    Client --> CF
    API --> CF
```

### Monorepo Dependency & Modular Monolith Design

```mermaid
flowchart TD
    WEB["apps/web"]
    API["apps/api"]
    UI["packages/ui"]
    CONTRACTS["packages/contracts"]
    EMAILS["packages/emails"]
    DB["packages/db"]
    CONFIG["packages/config"]

    WEB --> UI
    WEB --> CONTRACTS
    WEB --> CONFIG
    API --> CONTRACTS
    API --> DB
    API --> EMAILS
    API --> CONFIG
    UI --> CONFIG
    CONTRACTS --> CONFIG
    EMAILS --> CONFIG
    DB --> CONFIG
```

- **Lightweight Modular Monolith (`apps/api`):** Each domain module organizes into `controllers/`, `services/`, and `repositories/`. Cross-module **writes** must go through another module's exported service or `pg-boss` async jobs; read-only cross-module Drizzle joins are permitted for dashboard and analytics views.
- **Shared Contract Discipline:** `packages/contracts` (Zod) is the sole source of truth for API DTOs; `apps/web` never imports `packages/db`.
- **Defense-in-Depth Security:** Better Auth same-site `httpOnly` cookie sessions (with short-lived signed cookie cache), global default-deny RBAC guards (`student | mentor | admin`), per-module Policy helpers enforcing strict cohort/ownership scoping (`student` enrolled/own only; `mentor` assigned cohorts/mentees only), mandatory `admin` TOTP 2FA, dual-layer Redis-free rate limiting (reverse proxy + `@nestjs/throttler`), append-only PostgreSQL `audit_logs`, Cloudflare Turnstile on public/auth forms, and `StoragePort` uploads with magic-byte MIME validation, size limits, private storage, and authenticated streaming downloads.

---

## Development & Agentic Workflow

This repository enforces a strict, industry-standard workflow for both human contributors and AI agents (fully specified in [`agents/specs.md`](./agents/specs.md)):

- **GitFlow Branching:**
  - `main` = production (deploys to Milesweb VPS via GitHub Actions).
  - `develop` = integration branch.
  - **Every feature, fix, chore, docs, refactor, or test change MUST start on a new branch** cut from `develop` (or `hotfix/*` from `main` for urgent production fixes).
- **Atomic Micro-Commits:** Commit small, single-concern, green changes using **Conventional Commits** (`<type>(<scope>): <summary>`).
- **Strict HITL (Human-in-the-Loop):** AI agents must present an approved plan before editing code and must obtain explicit human approval before DB migrations, dependency changes, auth/security edits, Docker/CI/VPS changes, `git push`, or Draft PR creation. Only humans merge PRs.
- **Automated Quality Gates:** Biome (`lint` + `format`), Lefthook git hooks (blocking commits on `main`/`develop` + `commitlint`), Vitest unit tests, Supertest + Testcontainers (PostgreSQL 18) integration tests, MSW frontend tests, and Playwright E2E tests.

---

## Deployment & Operations Overview

- **CI (GitHub Actions):** Runs Biome lint/format, TypeScript `typecheck`, full build, Vitest, Testcontainers integration, and Playwright E2E checks on every PR targeting `develop` or `main`.
- **CD (GitHub Actions → Milesweb VPS):** Merges to `main` deploy via SSH using Docker Compose (`docker compose up -d --build`) with:
  1. Automated pre-migration `pg_dump` backup before running Drizzle migrations.
  2. Multi-stage non-root containers verified via `/health` checks behind Caddy/Nginx auto-TLS.
  3. Scheduled daily PostgreSQL and upload-volume backups with retention on the VPS.

---

## Documentation Map

| Document | Purpose |
|---|---|
| [`README.md`](./README.md) | High-level project overview, tech stack, monorepo structure, and architecture |
| [`SPECS.md`](./SPECS.md) | Root quick-navigation pointer to the canonical specifications |
| [`agents/specs.md`](./agents/specs.md) | Canonical developer specs, agentic guardrails, security/upload standards, verification gates, ops rules, and ADRs |
| [`AGENTS.md`](./AGENTS.md) | Root auto-discovered AI agent orchestrator shim and P0 rules |
