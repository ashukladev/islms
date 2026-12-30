# TODO's

## Phase 1: Production vertical slice

**Scope:** Six static marketing pages, Better Auth login for pre-provisioned users, an admin dashboard shell, and empty student and mentor landing pages. Target a tested production deployment; install only dependencies needed for this slice and its required tooling.

**Out of scope:** Public registration, invitations, password-reset flow, inquiry submission, custom CMS, live dashboard metrics, and full scholar, mentor, or admin workflows.

### Planning and foundations

### Authentication, authorization, and security
 
- [ ] Complete the separate human-approved Caddy/Nginx reverse-proxy edge layer and migration execution. The application-layer Turnstile and Redis-free throttling are implemented, but these ops actions remain pending explicit approval.

### Marketing and authenticated pages

- [ ] Add later marketing and admin feature modules and contracts as needed, preserving API module write boundaries and obtaining database or migration approval before any schema change.

### Verification and production

- [ ] Extend integration and end-to-end suites alongside implemented auth, marketing, and admin features. Extend environment validation and `.env.example` only after approval for each new setting.
- [ ] Add focused unit tests, PostgreSQL 18 Testcontainers/Supertest integration tests, MSW frontend tests, and Playwright critical-flow tests. Cover login/logout, session revocation, role isolation, admin TOTP setup and denial before verification, bot/rate-limit enforcement, audit events, and marketing rendering.
- [ ] At each micro-commit, pass typecheck, Biome lint/format, and affected Vitest tests. Before requesting push or a draft PR, pass the full monorepo build, Vitest, Supertest/Testcontainers, MSW, and Playwright gates.
- [ ] With explicit ops approval, configure non-root multi-stage containers, PostgreSQL 18, same-site reverse proxy with TLS and edge rate limits, health checks, and CI/CD for the VPS. Obtain domains, production accounts, and service configuration securely; never commit secrets.
- [ ] With required approvals, prepare migration and deployment procedures with a pre-migration backup, daily backup retention, restore drill, rollback instructions, and health verification. Apply approved migrations and verify the deployed slice.
- [ ] Request separate human approval before pushing or opening a draft PR. Only a human merges; production release follows the approved human integration and deployment process. Record verification evidence and actual release completion when achieved.

## Goal B: MVP Admin Dashboard Roadmap (Planned — Execute on Dedicated Phase Branches)

> **Scope Lock:** MVP Admin Dashboard operations derived from `agents/Admin/Incepto_Scholars_Admin.md` and `agents/Admin/Incepto_Admin_Screen_Specs.md`. Keep the 3-role model (`student | mentor | admin`), defer Post-MVP features (§20F Email Templates, §20G Swimlane Kanban, Calendar Week View, Blog/CMS), and translate Supabase idioms into NestJS Policy guards, Drizzle ORM (PostgreSQL 18), Better Auth, `StoragePort`, and `pg-boss`. Every schema/migration, dependency, auth/security, and ops edit requires separate HITL approval.

### Phase 2A: Programmes, PhD Phases / DBA Blocks & Cohort Management (§20A, §21A, §20D)

- [x] **(HITL Schema Gate)** Design and migrate core academic tables in `packages/db`: `programmes` (PhD Rise/Climb/Crest/Soar + DBA Focus/Comprehensive), `phases` (`programme_type` `'phd'|'dba'`, `block_code` `D, B1..B6, AUDIT, C1..C5`, `session_count`), `cohorts` (`winter|spring|summer|autumn`, `year`, `capacity`, `status`), `students` (`ISC-YYYY-NNNN` sequence, `user_id` link, `source`), `enrolments` (`programme_type`, `dba_tier`, `mentor_id`, `payment_plan`, lifecycle `status` enum), `phase_assignments`, `phase_audit_log`, `enrolment_events`, and `dims_responses`.
- [x] Add Zod contracts in `packages/contracts` for programmes, PhD phases / DBA blocks, and cohort CRUD/analytics DTOs.
- [x] Build NestJS `ProgrammesModule` and `CohortsModule` (`controllers/`, `services/`, `repositories/`) with deterministic phase/block seed data, auto `{Season} {Year}` cohort naming, capacity soft-warnings, cohort avg progress queries, bulk mentor assignment, CSV export, and `audit_logs` tracking.
- [x] Build `/admin/programmes` (PhD P0–P8 & DBA D/B1–B6/★Audit/C1–C5 reference matrices) and `/admin/cohorts` (Cohort list, Create Cohort modal, bulk actions).
- [x] Add Vitest unit tests, Testcontainers/Supertest integration tests, MSW mocks, and Playwright smoke tests for programmes & cohorts.

### Phase 2B: Admissions Pipeline, Student Enrolment & Student Detail Lifecycle (§20G MVP, §30A, §30B, §11C) — Completed

*(All Phase 2B tasks moved to `COMPLETED TASKS` below.)*

### Phase 2C: Sessions, Google Meet Links, Dual Mentor Notes, Calendar & Mentor Workload (§10A, §10B, §10C, Calendar, §20E) — Completed

*(All Phase 2C tasks moved to `COMPLETED TASKS` below.)*

### Phase 2D: Documents Pipeline, Recycle Bin, Resume/Revisit, Achievements & Scholar Vault (§11A, §11B, §20B, §20C) — Completed

*(All Phase 2D tasks moved to `COMPLETED TASKS` below.)*

### Phase 2E: Payments, In-App Notifications, Live Dashboard Home, Audit Trail, Assessments & Staff Settings (§30C, §14A, §30D, Dashboard Home) — Completed

*(All Phase 2E tasks moved to `COMPLETED TASKS` below.)*

# COMPLETED TASKS

- [x] Implement the frontend-only **Ananya** bottom-right floating callback widget inside `MarketingShell` (public marketing pages only, excluded from `/admin/*`, `/login`, and `/scholars`): hover-expanding circular launcher revealing a telephone icon and `"Would you like a call back?"`, bottom-right floating chat window with X/Y margins, Zod callback contracts (`@incepto/contracts/callback` subpath), pure IST Mon–Fri calendar dropdown with past/weekend dates disabled, highlighted open vs. crossed-out unavailable time slots behind a swappable `CallbackAvailabilityProvider` interface, production-clean confirmation bubble with session slot lockout, reusable `CallbackWidgetProvider` / `incepto:open-callback-widget` event bridge, unit tests, and Playwright E2E coverage (no Calendly API, backend, DB migrations, or new dependencies).

- [x] **(Phase 2E / HITL Schema Gate)** Design and migrate `assessment_reviews` (Threshold 1 / Threshold 2) and Phase 2E `NotificationType` values (`document_shared`, `phase_complete`) in `packages/db`, building on existing `payment_records` and `notifications`.
- [x] **(Phase 2E)** Add Zod contracts in `packages/contracts` for `PaymentsModule`, `NotificationsModule`, `AssessmentsModule`, `DashboardModule`, `AuditModule`, and `AdminUsersModule`.
- [x] **(Phase 2E)** Build NestJS `PaymentsModule` (manual payment recording, `INV-YYYY-seq-letter`, quarterly KPIs, nightly `pg-boss` overdue cron), `NotificationsModule` (recipient preview, bulk `admin_manual`, `document_shared` hook, read-state), `AssessmentsModule` (T1/T2 queue + review), `DashboardModule`, `AuditModule`, and `AdminUsersModule` (provisioning, role change, deactivation + session revocation, TOTP reset).
- [x] **(Phase 2E)** Build live `/admin` Dashboard Home, `/admin/payments`, `/admin/notifications`, `/admin/assessments`, `/admin/audit-trail`, `/admin/settings`, and complete admin sidebar in `AdminShell`.
- [x] **(Phase 2E)** Pass Tier 2 verification (`lint`, `typecheck`, `build`, Vitest, Testcontainers/Supertest integration, MSW mocks, and Playwright E2E routes).

- [x] **(Phase 2D / HITL Schema Gate)** Design and migrate `documents`, `achievement_types`, `student_achievements`, `scholar_vault_items`, `phase_assignments` `'paused'` status, and optional `UPLOADS_DIR` env setting in `packages/db`, `packages/config`, and `.env.example`.
- [x] **(Phase 2D)** Add Zod contracts in `packages/contracts` for documents, recycle bin, §20B phase Resume/Revisit, achievements, and scholar vault DTOs.
- [x] **(Phase 2D)** Implement `StoragePort` (`LocalDiskStorageAdapter` on `UPLOADS_DIR`), `DocumentsModule` (magic-byte MIME validation, 10MB/25MB size limits, opaque UUID keys, authenticated streaming downloads with `X-Content-Type-Options: nosniff`, `visible_to_student` gating, mentor cohort/mentee scoping, soft-delete/restore, and nightly `pg-boss` 30-day Recycle Bin purge cron), admin-only §20B Phase Resume/Revisit in `StudentsModule`, `AchievementsModule` (event-driven auto-awarding), and `ScholarVaultModule`.
- [x] **(Phase 2D)** Build `/admin/documents`, `/admin/documents/recycle-bin`, §20B Resume/Revisit UI controls on `/admin/students/[id]`, `/admin/achievements`, and `/admin/scholar-vault`.
- [x] **(Phase 2D)** Add magic-byte unit tests, Testcontainers/Supertest integration tests (magic-byte rejection, `visible_to_student` / IDOR download isolation, 30-day retention purge, admin-only Resume/Revisit guard, Scholar Vault), MSW mocks, and Playwright E2E coverage for Phase 2D.

- [x] **(Phase 2C / HITL Schema Gate)** Design and migrate `sessions`, `session_notes`, and append-only `session_notes_log` (with mutation-blocking trigger) in `packages/db`.
- [x] **(Phase 2C)** Add Zod contracts in `packages/contracts` for session CRUD, strict Google Meet URL regex, dual mentor notes, student-safe `StudentSessionNoteDto`, calendar month query/response, and mentor workload DTOs.
- [x] **(Phase 2C)** Build NestJS `SessionsModule` (`controllers/`, `services/`, `repositories/`, `sessions.policy.ts`) with role/cohort scoping, strict column-exclusion student notes query, join window state machine, transactional note versioning, `session_meet_added` notifications, and `pg-boss` jobs (`sessions_meet_missing_48h`, `sessions_upcoming_24h`, `sessions_auto_no_show`).
- [x] **(Phase 2C)** Build `/admin/sessions`, `/admin/sessions/meet-links`, `/admin/sessions/[id]/notes`, `/admin/calendar` (`CAL_COLOUR_MAP`), `/admin/mentors`, and `/admin/mentor` (self-only workload).
- [x] **(Phase 2C)** Add unit, Testcontainers/Supertest integration (column-exclusion, mentor isolation, Meet validation, append-only log, jobs), MSW, and Playwright E2E coverage for Phase 2C.

- [x] **(Phase 2B)** Install approved `pg-boss` dependency in `apps/api` and add `PgBossModule` for PostgreSQL-backed background cron jobs.
- [x] **(Phase 2B / HITL Schema Gate)** Design and migrate `applications`, `application_status_log`, `payment_records`, `notifications`, and `enrolments.application_id` in `packages/db`.
- [x] **(Phase 2B)** Add Zod contracts in `packages/contracts` for admissions pipeline transitions, 4-step §30A enrolment, §30B profile/reassignment, §11C DIMS scores, and lifecycle transitions.
- [x] **(Phase 2B)** Build NestJS `StudentsModule` (transactional §30A enrolment with Better Auth student user provisioning, `ISC-YYYY-NNNN` code, initial phase/block unlock, payment schedule, welcome notification, mentor ≥8 warning; §30B profile & reassignment; §11C DIMS & lifecycle; mentor-scoped read isolation; daily `pg-boss` `auto_archive` cron) and `AdmissionsModule` (strict pipeline transitions, duplicate email guard, automatic §30A enrolment on `enrolled`).
- [x] **(Phase 2B)** Build `/admin/applications` (flat MVP Kanban + table + detail modal + status history + manual application form), `/admin/students` (All Students table + 4-step Enrolment Wizard), and `/admin/students/[id]` (§11C/§30B Student Detail with conditional PhD phase vs DBA block UI, DIMS editor, lifecycle controls, and payment schedule).
- [x] **(Phase 2B)** Add unit, Testcontainers/Supertest transition & mentor-isolation integration tests, MSW mocks, and Playwright E2E smoke tests for Phase 2B.

- [x] **(Goal A)** Install approved `qrcode` and `@types/qrcode` dependencies in `apps/web` and update `bun.lock`.
- [x] **(Goal A)** Add `TotpRecoveryRequestSchema` and `TotpChallengeResponseSchema` in `packages/contracts`, update `AuthController.recoveryTotp`, add `@Public() GET /auth/totp/challenge`, and scope `@SkipThrottle` buckets so login/TOTP limits apply only to their target endpoints.
- [x] **(Goal A)** Rebuild `/setup-2fa` (`SetupTotpForm`) with centered `.auth-shell` layout, step indicator, QR code rendering, collapsible manual Base32 setup key + copy button, 2-column numbered backup recovery codes grid with Copy all + Download `.txt` + mandatory saved confirmation, and `one-time-code` input.
- [x] **(Goal A)** Fix `/verify-2fa` challenge gating (resolving the unauthenticated `twoFactorRedirect` loop) and upgrade `VerifyTotpForm` to toggle between 6-digit TOTP and `XXXXX-XXXXX` backup recovery codes.
- [x] **(Goal A)** Add unit, MSW, and Playwright E2E coverage for 2FA setup, challenge, and recovery flows and document the Goal B MVP Admin Dashboard roadmap (Phases 2A–2E) in `PROGRESS.md`.
- [x] Build responsive static marketing routes for the homepage, About Us, IS Climb, programme comparison, How It Works, and Contact Us.
- [x] Build unified role login, role-aware redirects, logout, mandatory admin TOTP setup/verification, and role-protected student, mentor, and admin landing shells with honest empty states.
- [x] Add an idempotent local seed command for student, mentor, and admin demo accounts with the shared local password `InceptoDemo123!`.
- [x] Document and track the supplied Incepto logo assets in `agents/specs.md` and preserve all four files in `apps/web/public/`.
- [x] Document local Bun setup, demo credentials, migration, seeding, start, and browser testing commands.
- [x] Design Better Auth integration, PostgreSQL/Drizzle schemas and migration SQL, session routing, role assignments, and safe operator-run account provisioning/recovery with separate approvals.
- [x] Provision student, mentor, and admin accounts through a protected operator-run command using Better Auth APIs without exposing secrets in Git, logs, command history, or process arguments.
- [x] Implement PostgreSQL-backed email/password login and logout with same-site `httpOnly`, `Secure`, `SameSite=Lax` cookie routing and DB-bypassing session checks for authoritative revocation.
- [x] Enforce global default-deny authentication and role guards with explicit public-route opt-in and verified-session principal derivation.
- [x] Require admin TOTP enrollment and verification before regular admin resources, with a narrowly scoped setup flow and audited recovery/reset hooks.
- [x] Implement server-verified Cloudflare Turnstile and application-layer per-IP/per-account Redis-free login and TOTP throttling.
- [x] Implement the insert-only append-only audit repository, sanitized metadata, audit events, and database trigger protection for auth and administrative actions.
- [x] Establish separate approval gates for later dependencies, schemas/migrations, auth/security, environment, ops/CI, specifications/ADRs, and push/PR actions.
- [x] Establish the no-unapproved-install guard for dependencies and browser/system tooling.
- [x] Establish the shared module and Zod contract pattern with a tested API health module.
- [x] Add responsive viewport metadata, mobile-safe base CSS, and mobile/desktop overflow smoke coverage.
- [x] Add an API `GET /health` response and Supertest/unit coverage.
- [x] Add non-root multi-stage Dockerfiles for the Next.js web app and NestJS API.
- [x] Add root `compose.yaml` with `incepto-web`, `incepto-api`, and `incepto-db`, named volumes, ports, and health checks.
- [x] Verify the local Compose stack with PostgreSQL 18, web HTTP 200, and API health HTTP 200.
- [x] Add Vitest unit/MSW, Supertest/Testcontainers PostgreSQL 18, and Playwright test runners with a passing scaffold smoke suite.
- [x] Obtain approval for the Phase 1 implementation plan and separate approval for the foundation dependencies and shared environment validation.
- [x] Document the project overview, target stack, architecture, and planned workspace in `README.md`.
- [x] Establish the root agent guardrails and canonical specifications, including security, testing, deployment, and architecture decisions.
- [x] Update the canonical specifications to require a new phase-named branch per phase and separate micro-commits for its subtasks.
- [x] Create `feat/phase-1-vertical-slice` from the updated `develop` branch.
- [x] Inventory the six marketing screens and admin login/dashboard designs and confirm the design and logo are tracked. The supplied frames are desktop-only.
- [x] Scaffold Bun/Turborepo, Next.js, NestJS, and shared config, contracts, and UI workspaces; add the project index and initial web/database and contracts import guards.
- [x] Select and install the approved foundation dependencies; configure TypeScript, Biome, Lefthook/commitlint, and Vitest.
- [x] Add approved `API_PORT` and `SITE_URL` validation and a secret-free `.env.example`; verify invalid or missing settings fail at startup.
- [x] Implement homepage two-part 4-slide lead questionnaire carousel (navy border/labels/dropdowns, 4-chunk progress bar, compact INSEAD-inspired height, responsive mobile layout) with Google Sign-In + 6-digit Email OTP verification, Turnstile/honeypot spam protection, consent checkbox, PostgreSQL persistence (`lead_email_otps` & `lead_inquiries` migration `0006`), `pg-boss`-backed idempotent Google Sheets Service Account sync (Columns `A` and `C:S`, preserving `B` Priority Colour and `T+` score formulas), and unit/integration/MSW/Playwright E2E tests.
