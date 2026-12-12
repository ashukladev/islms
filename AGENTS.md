# AGENTS.md — Incepto Scholars AI Agent Entrypoint

> **STOP AND READ FIRST.** This file is the mandatory root entrypoint for all AI coding agents, assistants, and sub-agents working in **Incepto Scholars (`incepto_scholars`)**.

---

## 1. Mandatory Startup Reading Order

Before planning or editing **any** file, read these documents in order:

1. **`AGENTS.md`** *(this file)* — non-negotiable P0 guardrails & routing.
2. **[`agents/specs.md`](./agents/specs.md)** *(pointed to by [`SPECS.md`](./SPECS.md))* — canonical developer specifications, architecture rules, security/upload policies, testing gates, ops rules, and ADRs.
3. **[`README.md`](./README.md)** — project overview, tech stack, monorepo structure, and deployment topology.
4. *Once scaffolded:*
   - `agents/AGENTS.md` — full orchestrator routing & sub-agent catalog (`agents/sub-agents/`, `agents/test/`, `agents/design/`).
   - `agents/project.index.json` — persistent memory cache of modules, routes, schemas, contracts, and ADRs.

---

## 2. Non-Negotiable P0 Guardrails

Every rule below is strictly enforced. See [`agents/specs.md`](./agents/specs.md) for full details.

- **Strict HITL — Plan First:** Never write or modify code on any task until a written implementation plan has been **explicitly approved by a human**.
- **Branch First (GitFlow):** Always verify `git branch --show-current` before any edit. **Never commit directly to `main` or `develop`.** Cut a new branch off `develop` (`feat/*`, `fix/*`, `chore/*`, `docs/*`, `refactor/*`, `test/*`) — or `hotfix/*` off `main` for urgent production fixes.
- **Atomic Micro-Commits:** Commit in small, single-concern, compilable/green increments using **Conventional Commits** (`<type>(<scope>): <summary>`).
- **Mandatory Human Approval Gates:** Pause and obtain explicit human approval before:
  - Editing `packages/db` schemas or generating/running Drizzle migrations
  - Adding, removing, or upgrading dependencies (`bun add` / `package.json`)
  - Modifying Auth (Better Auth / `twoFactor`), RBAC/Policy guards, rate limiting, `audit_logs`, Cloudflare Turnstile, or upload security
  - Modifying Dockerfiles, `docker-compose*.yml`, GitHub Actions, or VPS deploy scripts
  - Editing `.env` schemas, `agents/specs.md`, or ADRs
  - Running `git push` or opening a Draft PR (targeting `develop`)
- **Strictly Forbidden:** Merging PRs (humans merge only), `git push --force`, `--no-verify`, committing secrets/PII, or introducing `any` / `@ts-ignore` / `biome-ignore` without approved justification.
- **Architectural Boundaries:**
  - Lightweight Modular Monolith in `apps/api`: cross-module **writes** ONLY via exported module services or `pg-boss` jobs/events (never import another module's repository for writes). Read-only cross-module Drizzle joins are allowed for dashboards/reporting.
  - `apps/web` never imports `packages/db`; share DTOs strictly through `packages/contracts` (Zod).
  - All PDF/data file I/O goes through `StoragePort` with magic-byte MIME validation, size limits, private storage, and authenticated streaming downloads. No video streaming infrastructure.
  - Auth & Scoping: same-site Better Auth `httpOnly` cookie sessions, global default-deny RBAC + per-module Policy helpers (`student` enrolled/own only; `mentor` assigned cohorts/mentees only), mandatory `admin` TOTP 2FA, dual-layer Redis-free rate limiting, and append-only `audit_logs` on sensitive mutations.
- **Verification Gates (Definition of Done):**
  - *Every micro-commit:* `typecheck` + Biome `lint/format` + affected Vitest unit tests green.
  - *Before asking to push / open Draft PR:* full monorepo build + Vitest + Supertest/Testcontainers (Postgres 18) + MSW + Playwright critical flows green.

---

## 3. Target Workspace Commands *(Wired During Monorepo Scaffolding)*

Once the Bun + Turborepo monorepo is scaffolded, standardize on these root scripts:

| Task | Planned Command |
|---|---|
| Install dependencies | `bun install` |
| Start dev servers | `bun run dev` |
| Lint & format check (Biome) | `bun run lint` |
| Typecheck all workspaces | `bun run typecheck` |
| Unit tests (Vitest) | `bun run test` |
| Integration tests (Testcontainers / MSW) | `bun run test:integration` |
| End-to-end tests (Playwright) | `bun run test:e2e` |
| Full monorepo build | `bun run build` |
| DB migrations (Drizzle — requires HITL approval) | `bun run db:generate` / `bun run db:migrate` |

> **Keep `agents/project.index.json` up to date:** Whenever new modules, packages, routes, tables, or ADRs are added during development, update `agents/project.index.json` in the same branch so subsequent agent sessions stay accurate.
