# Incepto Scholars — Technical Specifications & Agentic Guardrails

> **Status:** Active (Foundational — Pre-Scaffolding)
> **Project:** Incepto Scholars (`incepto_scholars` / ISLMS)
> **Scope:** Canonical developer specifications, architectural guardrails, agentic workflow protocol, security/upload standards, verification gates, deployment safety, and Architecture Decision Records (ADRs).

---

## Table of Contents

1. [Document Governance & Single Sources of Truth](#1-document-governance--single-sources-of-truth)
2. [Non-Negotiable Agentic Guardrails (P0 Rules)](#2-non-negotiable-agentic-guardrails-p0-rules)
3. [GitFlow Branching, Micro-Commits & PR Protocol](#3-gitflow-branching-micro-commits--pr-protocol)
4. [Human-in-the-Loop (HITL) Autonomy & Approval Matrix](#4-human-in-the-loop-hitl-autonomy--approval-matrix)
5. [Architecture & Lightweight Modular Monolith (DDD) Guardrails](#5-architecture--lightweight-modular-monolith-ddd-guardrails)
6. [Security, Auth & File Upload Guardrails](#6-security-auth--file-upload-guardrails)
7. [Testing, Verification & Automated Quality Gates](#7-testing-verification--automated-quality-gates)
8. [Containerization, Docker Compose & Milesweb VPS Operations](#8-containerization-docker-compose--milesweb-vps-operations)
9. [Architecture Decision Records (ADRs)](#9-architecture-decision-records-adrs)

---

## 1. Document Governance & Single Sources of Truth

Every human engineer and AI coding agent MUST respect the canonical source of truth for each concern:

| Concern | Single Source of Truth | Rule |
|---|---|---|
| **Project overview & onboarding** | `README.md` | High-level system architecture, tech stack, directory map, and setup overview. |
| **Root agent entrypoint** | `AGENTS.md` | Auto-discovered shim/router enforcing P0 guardrails and routing agents to `agents/`. |
| **Developer specs, guardrails & ADRs** | `agents/specs.md` (pointed to by root `SPECS.md`) | Authoritative ruleset. Must be updated in the same branch whenever architectural or contract decisions change. |
| **Persistent agent memory cache** | `agents/project.index.json` *(populated during scaffolding)* | Machine-readable index of apps, modules, routes, tables, contracts, and ADRs. Update whenever structure changes. |
| **Database schema & ERD** | `packages/db` (Drizzle ORM schema + migrations) | Never edit production databases manually. All schema changes flow through reviewed Drizzle migrations. |
| **API request/response contracts** | `packages/contracts` (Zod DTOs) | Shared between `apps/web` and `apps/api`. Never duplicate or drift API payload types. |
| **Environment validation** | `packages/config` (Zod env schemas) | Fail-fast validation on boot. Every new env var must be declared in the schema and `.env.example`. |
| **Transactional email templates** | `packages/emails` (React Email `.tsx`) | Never inline raw HTML email strings inside NestJS services. |

---

## 2. Non-Negotiable Agentic Guardrails (P0 Rules)

These rules apply to **every** AI agent and sub-agent operating in this repository without exception:

1. **Plan First — Strict HITL Before Any Code:** Before modifying any repository file on any task, read `AGENTS.md`, `agents/specs.md`, and `agents/project.index.json` (once present), present a clear written implementation plan, and wait for **explicit human approval**.
2. **Branch First — Never Touch `main` or `develop` Directly:** Before starting each phase, create a new phase-named GitFlow branch off `develop`. Perform its subtasks on that branch. Independent work outside a phase requires its own branch off `develop` (or `hotfix/*` off `main` for urgent production fixes).
3. **Atomic Micro-Commits:** Commit each phase subtask in small, single-concern, compilable/green increments using **Conventional Commits**. Never bundle unrelated changes into a single commit.
4. **Pause at Approval Gates:** Never execute any action in the **Mandatory Human Approval** tier (Section 4) — including DB migrations, adding dependencies, auth/security changes, or `git push` — without explicit approval.
5. **Respect Verification Gates:** Never claim a task is done, commit broken code, or open a draft PR while typecheck, Biome lint/format, or required test tiers are failing.
6. **Zero Bypass / Zero Suppression:** Never use `--no-verify`, `git push --force`, `any`, `@ts-ignore`, `@ts-expect-error`, or lint-disable comments without an explicit, justified comment or ADR approved by a human.
7. **Scope Discipline:** One branch = one phase or one cohesive independent task. Do not perform unrequested drive-by refactors, dependency upgrades, or formatting sweeps outside the approved scope.
8. **Sub-Agent Separation of Duties:** When delegating work to sub-agents, keep research/review sub-agents read-only and scope implementation sub-agents to explicit files/modules. Always verify sub-agent output before committing.
9. **No Video Streaming Scope Creep:** Incepto Scholars is a document/data-centric LMS (PDF & structured data uploads). Do not introduce video transcoding, HLS/DASH streaming pipelines, or media CDN infrastructure.
10. **Secrets & PII Safety:** Never hardcode, commit, echo, or log credentials, API keys, session tokens, or student PII.
11. **Progress History:** Maintain `PROGRESS.md` with exactly two major sections: `TODO's` for remaining work and `COMPLETED TASKS` for implemented work. Keep TODO items unchecked (`[ ]`) and move completed items out of TODOs into the completed section as checked items (`[x]`). Do not retain completed work in the TODO section.
12. **No Unapproved Installation:** Never add, remove, upgrade, or install dependencies, browser binaries, global tools, or system packages without explicit human approval for that exact change. Keep Playwright and browser configuration pinned to an already installed local browser unless a browser installation is separately approved.

---

## 3. GitFlow Branching, Micro-Commits & PR Protocol

### Branching Topology (GitFlow)

```mermaid
flowchart LR
    MAIN["main (Production — deploys to Milesweb VPS)"]
    DEV["develop (Integration branch)"]
    FEAT["feat/* · fix/* · chore/* · docs/* · refactor/* · test/*"]
    HOTFIX["hotfix/* (Urgent prod fixes only)"]

    MAIN --> DEV
    DEV --> FEAT
    FEAT -- "Draft PR → Human Review & Merge" --> DEV
    DEV -- "Release PR → Human Merge" --> MAIN
    MAIN --> HOTFIX
    HOTFIX -- "Human Merge" --> MAIN
    HOTFIX -- "Back-merge" --> DEV
```

### Mandatory Branching Rules

- **Long-lived protected branches:**
  - `main`: Production-ready state. Pushes/merges trigger Milesweb VPS deployment via GitHub Actions.
  - `develop`: Active integration branch. All regular development branches cut from and target `develop`.
- **Phase branches:** Before beginning each new phase, create a new typed branch named for that phase from `develop` (for example, `feat/phase-1-vertical-slice`). Complete its approved subtasks on that branch, with separate micro-commits for each subtask; do not create subtask branches. A later phase starts on a new branch from `develop` after the preceding work has been integrated as appropriate.
- **Independent work:** For a feature, fix, chore, documentation update, refactor, or test change outside a phase, create a dedicated typed branch from `develop`. Urgent production fixes use a `hotfix/*` branch from `main`.
- **Mandatory pre-work check:** Before editing any file, verify the active branch with `git branch --show-current`. If on `main` or `develop`, **stop and create the appropriate branch first**.
- **Branch naming convention:** `<type>/<short-kebab-description>`
  - `feat/<name>` — new user-facing capability or module
  - `fix/<name>` — bug fix on `develop`
  - `chore/<name>` — tooling, dependencies, project setup, CI/Docker config
  - `docs/<name>` — documentation, specs, ADRs
  - `refactor/<name>` — behavior-preserving internal restructuring
  - `test/<name>` — test additions or test-infrastructure improvements
  - `hotfix/<name>` — urgent production fix cut from `main` (merged back to both `main` and `develop`)

### Atomic Micro-Commit Discipline

- **Commit early, commit small:** Each phase subtask must have its own micro-commit or sequence of micro-commits. Each commit should represent **one logical, reviewable step** (e.g., adding a Zod contract, adding a Drizzle table, implementing a service method + its unit tests, adding a UI component).
- **Always green per commit:** Once the monorepo is scaffolded, every micro-commit MUST pass `typecheck`, `lint` (Biome), and affected unit tests (Vitest) before committing.
- **Conventional Commits format:**
  ```text
  <type>(<scope>): <imperative lowercase summary>
  ```
  - Valid types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `ci`, `perf`, `build`, `revert`.
  - Scopes: `web`, `api`, `db`, `contracts`, `ui`, `emails`, `config`, `agents`, `specs`, `docker`, `ci`, or a specific NestJS module name.
  - Example: `feat(admissions): add zod contract for student inquiry form`

### Push, Draft PR & Merge Rules

- Agents **MUST request explicit human approval** before running `git push` or creating a draft PR.
- Once approved, agents may push only their feature branch (`git push -u origin <branch>`) and open a **Draft Pull Request** targeting `develop` with:
  - Summary of changes and linked spec/ADR sections
  - Verification evidence (commands run & test results)
  - Explicit checklist of any migrations, env vars, or security surfaces touched
- **Only humans merge PRs.** Agents NEVER merge PRs, push to `main`/`develop`, rewrite shared history (`--force`), or delete remote branches.

---

## 4. Human-in-the-Loop (HITL) Autonomy & Approval Matrix

This repository operates under a **Strict HITL** governance model:

| Category | Agent Permission | Required Gate |
|---|---|---|
| Reading codebase, searching docs, inspecting git history/status | **Autonomous** | None |
| Writing/editing scoped application, UI, test, or doc files | **After Plan Approval** | Written plan explicitly approved by human before first edit |
| Running local checks (`typecheck`, `biome`, `vitest`, `playwright`) | **Autonomous** | Keep commands sandboxed when possible |
| Creating local phase or independent-work branch & atomic local micro-commits | **After Plan Approval** | Phase and regular work branches start from `develop`; urgent `hotfix/*` branches start from `main`; never commit on `main`/`develop` |
| Database schema edits (`packages/db`) or generating/running Drizzle migrations | **Human Approval Required** | Present exact schema diff & migration SQL before executing |
| Adding, removing, or upgrading dependencies (`bun add` / `package.json`) | **Human Approval Required** | Justify package necessity, license, and bundle/runtime impact |
| Modifying Auth (Better Auth), RBAC guards, Turnstile, or upload security | **Human Approval Required** | Explicit security review of the diff before finalizing |
| Modifying Dockerfiles, `docker-compose*.yml`, GitHub Actions, or VPS scripts | **Human Approval Required** | Explicit ops/deploy review before applying |
| Modifying `.env` validation schemas or `.env.example` | **Human Approval Required** | Never read or expose real `.env` secrets |
| Running `git push` or opening a Draft PR | **Human Approval Required** | Present commit log (`git log --oneline`) & verification summary first |
| Updating `agents/specs.md` or adding/modifying ADRs | **Human Approval Required** | Explicit approval on spec/ADR changes |
| Direct commits to `main`/`develop`, merging PRs, `--force`, `--no-verify` | **Strictly Forbidden** | Never allowed under any circumstance |

---

## 5. Architecture & Lightweight Modular Monolith (DDD) Guardrails

### Monorepo Package Dependency DAG

Dependencies flow strictly downward. Circular dependencies between workspaces are forbidden.

```mermaid
flowchart TD
    WEB["apps/web (Next.js 16)"]
    API["apps/api (NestJS Modular Monolith)"]
    UI["packages/ui (shadcn/ui + Canvas rosette)"]
    CONTRACTS["packages/contracts (Zod DTOs)"]
    EMAILS["packages/emails (React Email)"]
    DB["packages/db (Drizzle ORM + Migrations)"]
    CONFIG["packages/config (tsconfig, Biome, Env Zod)"]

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

- `apps/web` **MUST NOT** import `packages/db` directly — all data mutations and authenticated queries go through `apps/api` (or server-side fetch to `apps/api` validated by `packages/contracts`).
- `packages/contracts` **MUST** remain runtime-light (pure Zod schemas and inferred TypeScript types — zero NestJS, React, or Drizzle imports).

### Backend (`apps/api`) — Lightweight Modular Monolith Rules

Each business domain lives in a self-contained NestJS module under `apps/api/src/modules/<domain>/`:

```text
apps/api/src/modules/<domain>/
├── <domain>.module.ts       # Declares explicit public exports
├── controllers/             # HTTP route handlers, Zod validation, RBAC guards
├── services/                # Business rules, orchestration, authorization checks
├── repositories/            # Drizzle data access for this module's tables
└── dto/ (optional)          # Thin wrappers referencing packages/contracts Zod schemas
```

- **Write Isolation (Strict):**
  - Each module exclusively owns **writes** (`INSERT`, `UPDATE`, `DELETE`) to its designated Drizzle tables.
  - Cross-module mutations MUST go through another module's **exported Service** (facade) or an asynchronous **`pg-boss` job/event**.
  - NEVER import another module's repository directly to mutate its data.
- **Read Pragmatism (Allowed for Dashboards/Reporting):**
  - Read-only cross-module Drizzle joins are explicitly permitted for aggregate views (e.g., Admin Dashboard metrics, Scholar progress summaries).
  - Place cross-module read queries in dedicated read/query repositories or query services so write boundaries remain unmistakable.
- **Port/Adapter Boundaries:**
  - External infrastructure concerns (file storage, outbound email, Turnstile verification) MUST be injected behind NestJS provider interfaces (ports) so adapters can be swapped cleanly and mocked in tests.
- **Background Jobs (`pg-boss`):**
  - Use PostgreSQL-backed `pg-boss` for asynchronous tasks (transactional emails via Resend, bulk CSV/data import processing, scheduled cleanup). Do NOT introduce Redis.
  - All job handlers MUST be **idempotent** and define explicit retry/dead-letter policies.

### Frontend (`apps/web`) — Rendering & State Boundaries

- **Route Surfaces:**
  - `/` & public pages: Marketing site + Custom CMS content rendered with Next.js 16 RSC + ISR/SSR.
  - `/scholars/*`: Authenticated Student portal (protected layout, Better Auth session verification).
  - `/admin/*`: Authenticated Admin & Mentor portal (strict role-gated layout).
- **State Ownership Rules (No Mixing):**
  - **Server state:** TanStack Query v5 exclusively (never mirror API payloads into Zustand).
  - **Ephemeral UI state:** Zustand (modals, sidebar state, multi-step UI controls).
  - **Forms:** React Hook Form + Zod resolvers powered by `packages/contracts`.
  - **URL/filter/pagination state:** `nuqs` (shareable, reload-safe URL params).
- **UI Components:** Build shared primitives and the Canvas rosette module inside `packages/ui` (Tailwind CSS + shadcn/ui). Avoid duplicating primitives inside `apps/web`.
- **Scheduling & Inbox:** Embed/link Calendly for student-facing booking flows; Zoho Mail serves human inbox workflows while Resend + React Email handles automated transactional outbound mail.

---

## 6. Security, Auth & File Upload Guardrails

Incepto Scholars enforces a **Defense-in-Depth LMS Baseline**:

### Authentication, RBAC & Resource Scoping
- **Better Auth Cookie Sessions & Same-Site Routing:**
  - Better Auth manages PostgreSQL-backed sessions via `httpOnly`, `Secure`, `SameSite=Lax` (or `Strict` where compatible) cookies. Never store session tokens in `localStorage` or `sessionStorage`.
  - Serve `apps/web` and `apps/api` under the **same site** behind the reverse proxy (`example.com` + `example.com/api/*`, or `example.com` + `api.example.com`) so `SameSite=Lax` cookies work reliably across Safari and Firefox without third-party cookie blocking.
  - Enable Better Auth's short-lived signed **cookie cache** (default `5m`) with rolling session expiry (default `7d`, both configurable via `packages/config`) while preserving instant DB-backed revocation on logout, suspension, or role downgrade.
- **Roles & Default-Deny API Posture:**
  - Roles: `student | mentor | admin`.
  - A global NestJS Auth & Role guard protects all endpoints by default. Public endpoints (marketing CMS reads, Turnstile-guarded inquiry forms, `/health`, auth callbacks) MUST explicitly opt in with `@Public()`.
- **Strict Cohort & Ownership Scoping (Lightweight ABAC/ReBAC):**
  - Enforce resource-level ownership and cohort boundaries via **per-module Policy helpers/guards** inside NestJS services (avoiding heavy external policy engines like CASL):
    - **`student`:** May only view/download materials for **enrolled cohorts** and read/write **their own** submissions and uploads.
    - **`mentor`:** May only view and grade scholars and submissions belonging to **their assigned cohorts/mentees** (no cross-cohort visibility).
    - **`admin`:** Full administrative access, subject to mandatory 2FA and audit logging.
  - **Anti-IDOR Enforcement:** Never trust client-supplied `userId`, `studentId`, `cohortId`, or `role`. Always derive the acting principal from the verified Better Auth session and verify server-side ownership or cohort assignment before reading/writing records or files.
- **Two-Factor Authentication (TOTP via Better Auth `twoFactor` Plugin):**
  - **Mandatory for `admin`:** Enforced via a setup gate blocking `/admin/*` mutations until TOTP 2FA is enabled.
  - **Optional opt-in for `mentor` and `student`.**
  - Issue one-time **backup recovery codes** (stored hashed at rest) during enrollment.

### PDF & Structured Data Upload Security (`StoragePort`)
- **Mandatory `StoragePort` Abstraction:** All file uploads, reads, and deletes MUST pass through `StoragePort` (`LocalDiskStorageAdapter` default on VPS; `S3StorageAdapter` swappable via config). Direct `node:fs` calls inside controllers or domain services are forbidden.
- **Magic-Byte MIME Validation:** Validate uploaded files by inspecting file **magic bytes** (not just file extensions or client `Content-Type` headers).
  - Default allowlist: PDF (`application/pdf`), structured data (`text/csv`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`), and safe images (`image/png`, `image/jpeg`, `image/webp`) where needed for CMS/profiles.
  - Strictly reject executable files, HTML/SVG scripts (unless explicitly sanitized and isolated), and unsupported binaries.
- **Size Limits:** Enforce a strict maximum payload size at both the reverse proxy and NestJS multipart layer (default **`25 MB`**, configurable via `packages/config` env schema).
- **Sanitized Keys & Private Storage:**
  - Never use user-provided filenames as disk paths. Generate opaque UUID/ULID storage keys and store sanitized display filenames only as DB metadata.
  - Persist files outside any public webroot directory.
  - Serve private course/student PDFs and data files **exclusively through authenticated streaming endpoints** (checking session + RBAC + ownership) with headers `Content-Disposition: attachment` (or `inline` for vetted PDFs) and `X-Content-Type-Options: nosniff`.

### Bot Protection, Rate Limiting, Audit Trail & Logging
- **Cloudflare Turnstile:** Required on all public forms (marketing lead/contact forms, public CMS submissions) and authentication entrypoints, with mandatory server-side token verification in `apps/api`.
- **Dual-Layer Rate Limiting (Redis-Free per ADR-002):**
  - *Edge layer:* The reverse proxy (Caddy/Nginx) enforces baseline per-IP request rate limits.
  - *Application layer:* `@nestjs/throttler` (in-memory store for single-VPS topology) enforces stricter per-IP and per-account-identifier limits on login, 2FA verification, password reset, Turnstile-protected public forms, and file upload routes.
- **Append-Only Admin & Auth Audit Trail (`audit_logs`):**
  - Maintain a dedicated append-only PostgreSQL table `audit_logs` in `packages/db` recording `actorId`, `actorRole`, `action`, `targetType`, `targetId`, `metadata` (sanitized JSON — zero secrets or raw PII), `ipAddress`, `userAgent`, and `createdAt`.
  - Mandatory audit coverage: role changes, user suspension/deletion, 2FA enrollment/reset/recovery usage, cohort/mentor assignment overrides, bulk data exports, and destructive CMS or file operations.
  - Application code MUST only `INSERT` into `audit_logs` (never `UPDATE` or `DELETE` audit rows).
- **Environment Fail-Fast:** Both `apps/web` and `apps/api` validate required environment variables on startup via `packages/config` Zod schemas and exit non-zero on misconfiguration.
- **Structured Logging Hygiene:** Log structured JSON with request correlation IDs. Redact `Authorization`, `Cookie`, passwords, Turnstile tokens, Resend/DB credentials, and sensitive student PII from all logs and error responses. Never leak stack traces to clients in production.

---

## 7. Testing, Verification & Automated Quality Gates

### TypeScript & Code Style
- **Language:** TypeScript 6.x with `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, and `exactOptionalPropertyTypes` where practical.
- **Linting & Formatting:** **Biome** is the single unified linter and formatter across the entire monorepo (configured in `packages/config`).
- **Zero Escape Hatches:** No `any`, `@ts-ignore`, `@ts-expect-error`, or `biome-ignore` without a concise inline justification approved during review.

### Automated Local Git Hooks (Lefthook)
Once scaffolded, **Lefthook** automates core guardrails locally:
- `pre-commit`:
  - Rejects commits attempted directly on `main` or `develop`.
  - Runs Biome check (`lint` + `format`) on staged files.
  - Runs `typecheck` on affected workspace packages.
- `commit-msg`:
  - Validates Conventional Commits format via `commitlint`.

### Tiered Definition of Done (Test-Alongside)

| Gate | Trigger | Mandatory Checks |
|---|---|---|
| **Tier 1 — Micro-Commit Gate** | Every local commit | `typecheck` + `biome check` + affected unit tests (**Vitest**) pass cleanly. |
| **Tier 2 — Pre-PR Gate** | Before asking human to approve `git push` / Draft PR | Full monorepo build + **Vitest** unit suite + **Supertest + Testcontainers (PostgreSQL 18)** API integration tests + **MSW** frontend integration tests + **Playwright** E2E tests for touched critical flows. |
| **Tier 3 — CI Gate** | Every PR targeting `develop` or `main` | GitHub Actions runs full lint, typecheck, build, unit, Testcontainers integration, and Playwright E2E checks as required status checks. |

### Testing Guidelines
- Use **Testcontainers (PostgreSQL 18)** for repository and Supertest API tests — never mock Drizzle/SQL queries for critical persistence or RBAC paths.
- Use **MSW** in `apps/web` integration tests to mock API contracts aligned with `packages/contracts`.
- Keep **Playwright** E2E suites focused on high-value user journeys (auth login/logout, role access isolation, marketing/CMS rendering, PDF upload/download, admin/scholar workflows).

---

## 8. Containerization, Docker Compose & Milesweb VPS Operations

### Container & Topology Standards

```mermaid
flowchart LR
    INTERNET((Internet HTTPS)) --> PROXY["Reverse Proxy (Caddy / Nginx · Auto-TLS)"]
    PROXY --> WEB["web container (Next.js 16 · non-root)"]
    PROXY --> API["api container (NestJS · non-root)"]
    WEB --> API
    API --> PG[("postgres container (PostgreSQL 18 + pg-boss)")]
    API --> UPLOADS[("Named Volume: uploads_data")]
    PG --> PGDATA[("Named Volume: pg_data")]
```

- **Dockerfiles (`apps/web`, `apps/api`):**
  - Multi-stage builds (deps → build → minimal runtime stage).
  - Run processes as a dedicated **non-root user**.
  - Pin major/minor base image tags (no `:latest` in production).
  - Expose unauthenticated lightweight `/health` endpoints checked by Docker `HEALTHCHECK`.
- **Reverse Proxy & TLS:** Caddy (recommended for zero-config automatic Let's Encrypt TLS) or Nginx runs inside the Docker Compose stack, terminating HTTPS and routing traffic to `web` and `api` while enforcing upload body-size caps and security headers.
- **Persistent Data:**
  - PostgreSQL 18 data stored on a named Docker volume (`pg_data`), never bound to ephemeral container storage and never exposed on a public host port (`5432` stays internal to the Docker network).
  - Local file uploads stored on a dedicated named Docker volume (`uploads_data`) mounted into `api` outside any public webroot.

### Database Backups, Migrations & CI/CD Deploy Flow
- **Automated Pre-Migration Backup (Mandatory):** Every production deploy script MUST run `pg_dump` (compressed, timestamped) to a host backup directory (and optionally off-VPS storage) **before** executing Drizzle migrations.
- **Daily Backup Retention:** Scheduled cron/timer on the Milesweb VPS runs daily `pg_dump` snapshots plus `uploads_data` sync with a documented retention window (e.g., 7 daily / 4 weekly) and periodic restore drills.
- **Deployment Pipeline (GitHub Actions → Milesweb VPS):**
  1. PRs to `develop` and `main` run full Tier 3 CI verification.
  2. Merges to `main` (human-approved only) trigger the deploy workflow over SSH (using a dedicated least-privilege deploy key stored in GitHub Secrets).
  3. Deploy sequence on VPS: pull/sync release → run pre-migration `pg_dump` → build/start containers (`docker compose up -d --build`) → apply Drizzle migrations → verify `/health` endpoints for `api` and `web`.
  4. On health-check failure, halt and surface rollback instructions (previous image tag + pre-migration `pg_dump` restore).

---

## 9. Architecture Decision Records (ADRs)

New architectural decisions MUST be appended here (or in `agents/adrs/` if the list grows) using sequential IDs (`ADR-006`, etc.) and require human approval.

### ADR-001: Lightweight Modular Monolith (NestJS + Drizzle + Shared Contracts)
- **Status:** Accepted
- **Context:** Incepto Scholars needs clean domain boundaries for an LMS (marketing/CMS, scholar workflows, admin/mentor operations) deployed onto a single Milesweb VPS without microservice network/ops overhead.
- **Decision:** Build `apps/api` as a NestJS Lightweight Modular Monolith (`controllers/`, `services/`, `repositories/`). Enforce strict cross-module write isolation via exported services or `pg-boss` events, while allowing read-only cross-module Drizzle joins for dashboards/reporting. Share Zod DTOs via `packages/contracts` and DB schema via `packages/db`.
- **Consequences:** Low operational complexity, fast type-safe iteration, and straightforward extraction of a module later if scaling demands it.

### ADR-002: PostgreSQL-First Infrastructure (`pg-boss` over Redis)
- **Status:** Accepted
- **Context:** Running Redis alongside PostgreSQL on a custom VPS adds memory overhead, extra persistence/backup concerns, and another failure mode.
- **Decision:** Use PostgreSQL 18 for relational data, Drizzle migrations, and `pg-boss` for background job queuing and scheduling.
- **Consequences:** Single stateful datastore to back up and monitor; transactional job enqueueing is possible alongside domain writes.

### ADR-003: Port/Adapter File Storage & No Video Streaming
- **Status:** Accepted
- **Context:** The LMS centers on PDFs and structured data uploads rather than hosted video streaming, and starts on a single Milesweb VPS while preserving cloud portability.
- **Decision:** Explicitly exclude video streaming from system scope. Abstract all file operations behind a `StoragePort` interface with `LocalDiskStorageAdapter` as the default (persisted on a private Docker volume) and `S3StorageAdapter` as a drop-in swappable implementation.
- **Consequences:** Zero vendor lock-in and minimal early infrastructure cost, with strict security controls (magic-byte checks, size caps, authenticated streaming downloads).

### ADR-004: Better Auth Cookie Sessions, Resource Scoping, Admin 2FA & Auditability
- **Status:** Accepted *(Amended)*
- **Context:** The platform serves distinct roles (`student | mentor | admin`) across `/scholars/*` and `/admin/*` with a Next.js web app and NestJS API behind one reverse proxy. Role checks alone cannot prevent cross-cohort/IDOR access, password-only admin accounts carry high blast radius, and a Redis-free VPS still requires abuse throttling and accountability for admin mutations.
- **Decision:** Standardize on Better Auth with same-site PostgreSQL-backed `httpOnly` cookie sessions (`7d` rolling TTL + `5m` signed cookie cache), global default-deny NestJS guards with explicit `@Public()` opt-in, per-module Policy helpers enforcing strict cohort/ownership scoping (`student` enrolled/own only; `mentor` assigned cohorts/mentees only), mandatory TOTP 2FA (`twoFactor` plugin + backup codes) for `admin` (optional for `mentor`/`student`), dual-layer Redis-free rate limiting (Caddy/Nginx + `@nestjs/throttler`), DB-backed 5-attempt/15-minute password lockout (`LoginLockoutService`), pluggable Cloudflare Turnstile behind `TurnstilePort` and `TURNSTILE_ENABLED` (`0` | `1`) on public/auth surfaces, and an append-only PostgreSQL `audit_logs` table for sensitive mutations.
- **Consequences:** Strong XSS resilience, instant session revocation, zero IDOR/cross-cohort leakage, hardened admin access, and full auditability without introducing Redis or heavy external policy engines.

### ADR-005: Biome + Lefthook + GitFlow + Strict HITL Agentic Workflow
- **Status:** Accepted
- **Context:** AI-assisted development accelerates output but introduces risks of drift, broken commits, unintended schema/dependency changes, and direct mutations on protected branches.
- **Decision:** Standardize on GitFlow (`main` + `develop` + typed phase or independent-work branches), a new phase-named branch per phase, atomic Conventional micro-commits for each phase subtask, Strict HITL plan-first and approval gates, tiered verification gates (Vitest/Testcontainers/Supertest/MSW/Playwright), Biome linting/formatting, and Lefthook local git hooks.
- **Consequences:** Predictable, auditable, reversible changes with high human oversight on all high-blast-radius operations.

## 10. Brand Assets

The approved Incepto Scholars brand assets are stored locally in `apps/web/public/` and must not be replaced or renamed without a documented brand update.

| Asset | Source Size | Intended Future Use |
|---|---|---|
| `Incepto_Logo.png` | 1436 x 736 PNG | Primary full logo for light, broad marketing layouts and header areas |
| `Incepto_Logo_Attached.png` | 1436 x 736 PNG | Alternate attached full-logo lockup for placements requiring the compact brand treatment |
| `Incepto_Logo_Grid.png` | 1355 x 657 PNG | Grid or showcase presentation of the full brand mark |
| `incepto_icon.png` | 527 x 531 PNG | Standalone app icon, favicon source, compact navigation mark, and social metadata |

Use the full logo on marketing surfaces and authenticated headers where horizontal space is available. Use `incepto_icon.png` for compact navigation and metadata. The standalone files remain in source control for future responsive and favicon variants.

## 11. Approved Visual Design Lock

The canonical visual design rules live in [`agents/design.md`](./design.md) alongside [`incepto.pen`](../incepto.pen). [`agents/design.md`](./design.md) is the single source for approved colours, typography (`Playfair Display` + `Inter` via `next/font`), phase colours, DBA badges, the HTML5 Canvas IS Flower Rosette, certificate specs, and UI rules.

### Lock Rules

- Follow [`agents/design.md`](./design.md) strictly: no colours outside `design.md`, tokens exposed in `packages/ui`, never hardcode hex in components.
- Marketing pages, login (`/login` from `Screen A1`), and authenticated shells (`/admin` from `Screen A2`) must use the approved `incepto.pen` frames and `agents/design.md` tokens as their implementation baseline.
- Do not alter approved colours, fonts, hierarchy, or visual specifications without explicit human approval.
