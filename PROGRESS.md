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

### Phase 2B: Admissions Pipeline, Student Enrolment & Student Detail Lifecycle (§20G MVP, §30A, §30B, §11C)

- [ ] **(HITL Schema Gate)** Design and migrate `applications` (with unique `(email, programme_id)`, `programme_type`, `dba_tier`, `status` enum, `interview_at`, `interview_meet_url`, `notes`) and append-only `application_status_log` in `packages/db`.
- [ ] Add Zod contracts in `packages/contracts` for admissions pipeline transitions, 4-step enrolment wizard, DIMS 5-dimension scores, and lifecycle transitions.
- [ ] Build NestJS `AdmissionsModule` enforcing strict stage transitions (`received → under_review → shortlisted → interview_scheduled → offer_sent → enrolled`; `rejected` from any stage; no stage skipping), append-only status history, duplicate email checks, and automatic transactional §30A enrolment when `status → 'enrolled'`.
- [ ] Build NestJS `StudentsModule` implementing transactional §30A enrolment (creating `students`, `enrolments`, first `payment_records`, initial `P0`/`D` `phase_assignments`, welcome `notifications`; mentor ≥8 active student warning), §30B profile edits & mentor/programme reassignment with `audit_logs`, §11C DIMS editor, lifecycle transitions (`active | deferred | reactivated | completed | withdrawn | suspended | archived`), and daily `pg-boss` `auto_archive` cron after 90-day `withdrawn` grace period.
- [ ] Build `/admin/applications` (flat MVP Kanban + Application Detail + status history + manual application form), `/admin/students` (All Students table + 4-step Enrolment Wizard), and `/admin/students/[id]` (Full Student Detail §11C/§30B with conditional PhD phase vs DBA block UI).
- [ ] Add unit, Testcontainers/Supertest transition & isolation tests, MSW mocks, and Playwright E2E tests for admissions and enrolment.

### Phase 2C: Sessions, Google Meet Links, Dual Mentor Notes, Calendar & Mentor Workload (§10A, §10B, §10C, Calendar, §20E)

- [ ] **(HITL Schema Gate)** Design and migrate `sessions` (`session_no`, `phase_id`, `scheduled_at` UTC, `duration_mins`, `meet_url`, `meet_added_at`, `meet_added_by`, `status`, `notified_24h`, `cancelled_reason`), `session_notes` (`student_feedback`, `internal_notes`, `version`), and append-only `session_notes_log` in `packages/db`.
- [ ] Add Zod contracts in `packages/contracts` for session CRUD, strict Google Meet URL regex (`^https://meet\.google\.com/[a-z]{3}-[a-z]{4}-[a-z]{3}$`), dual mentor notes, and a separate student-safe session note schema excluding `internal_notes`.
- [ ] Build NestJS `SessionsModule` with per-module Policy helper (`admin`: all; `mentor`: assigned mentees/sessions only; `student`: own sessions only), strict column-exclusion queries ensuring `internal_notes` never leaves mentor/admin scope (§10B API rule), active join window calculation (`-15m` to `+30m`), note versioning into `session_notes_log`, and `pg-boss` jobs (30-min `meet_missing` 48h admin alert; hourly 24h `session_upcoming` notification; auto `no_show` handling).
- [ ] Build `/admin/sessions` (§10A PhD phase / DBA block tabs, Create/Edit/Cancel/Complete), `/admin/sessions/meet-links` (§10C missing links queue), `/admin/sessions/[id]/notes` (§10B dual notes + version history), `/admin/calendar` (Month view with `CAL_COLOUR_MAP`, mentor/programme filters, session detail modal), and `/admin/mentors` + `/admin/mentor` (§20E workload table for `admin`, self-only workload for `mentor`).
- [ ] Add Supertest/Testcontainers column-exclusion leak tests, mentor cross-cohort isolation tests, Meet validation tests, and Playwright E2E tests.

### Phase 2D: Documents Pipeline, Recycle Bin, Resume/Revisit, Achievements & Scholar Vault (§11A, §11B, §20B, §20C)

- [ ] **(HITL Schema Gate)** Design and migrate `documents` (`storage_key`, `file_name`, `mime_type`, `file_size_bytes`, `uploaded_by`, `uploaded_by_admin`, `visible_to_student`, `withdrawn_by_student`, `deleted_at`), `achievement_types`, `student_achievements`, and `scholar_vault_items` in `packages/db`.
- [ ] Implement `StoragePort` (`LocalDiskStorageAdapter` on private `uploads_data` volume) and NestJS `DocumentsModule` with magic-byte MIME validation (PDF, DOCX, PPTX, XLSX, JPG, PNG), size limits (10MB doc / 25MB max), opaque UUID storage keys, authenticated streaming downloads (`X-Content-Type-Options: nosniff`), `visible_to_student` gating, soft-delete/restore, and nightly `pg-boss` hard-delete cron after 30-day Recycle Bin retention.
- [ ] Implement admin-only Phase Resume/Revisit controls (§20B: ≥10-char mandatory reason, `phase_assignments` mutation, `phase_audit_log` + `audit_logs`, student notification) and Achievements/Scholar Vault services (§20C: event-driven auto-awarded `student_achievements` read-only in admin + curated `scholar_vault_items` add/remove).
- [ ] Build `/admin/documents` (§11A upload + visibility toggle + streaming download), `/admin/documents/recycle-bin` (§11B amber/red expiry countdown + restore/hard-delete), Resume/Revisit UI controls on student detail, and `/admin/achievements` + `/admin/scholar-vault`.
- [ ] Add magic-byte rejection tests, `visible_to_student` / IDOR download tests, 30-day retention purge tests, admin-only Resume/Revisit guard tests, and Playwright E2E tests.

### Phase 2E: Payments, In-App Notifications, Live Dashboard Home, Audit Trail, Assessments & Staff Settings (§30C, §14A, §30D, Dashboard Home)

- [ ] **(HITL Schema Gate)** Design and migrate `payment_records` (`instalment_no`, `amount_due`, `amount_paid`, `due_date`, `paid_at`, `status`, `payment_mode`, `invoice_no` `INV-YYYY-seq-letter`), `notifications` (`student_id`, `admin_only`, `type`, `title`, `body`, `read_at`, `action_url`), and Threshold 1 / Threshold 2 assessment review records in `packages/db`.
- [ ] Build NestJS `PaymentsModule` (admin-only manual payment recording for `full | 50-50 | 3-instalment`, invoice number generator, quarterly revenue/pending/overdue aggregates, and nightly `pg-boss` overdue cron) and `NotificationsModule` (all 6 trigger types + `admin_manual` single/cohort bulk insert with recipient preview).
- [ ] Build NestJS `DashboardModule` (read-only cross-module Drizzle query service powering KPIs, SLA action alerts, Active Students table, Today's Sessions, Mini Calendar, By Programme breakdown, Resume/Revisit widget, Quarterly Enrolment, Application Pipeline counts, and Recent Activity feed), `AuditModule` (read-only searchable viewer over `audit_logs`), and `AdminUsersModule` (user provisioning, deactivation, 3-role assignment, TOTP reset).
- [ ] Build live `/admin` Dashboard Home (replacing Phase 1 shell), `/admin/payments` (§30C), `/admin/notifications` (§14A), `/admin/assessments` (Threshold 1 / Threshold 2 review queues), `/admin/audit-trail`, `/admin/settings` (§30D), and complete collapsible admin sidebar matching `Incepto_Scholars_Admin.md`.
- [ ] Pass full Tier 2 verification across the completed MVP Admin Dashboard (`lint`, `typecheck`, `build`, Vitest, Supertest/Testcontainers, MSW, and Playwright E2E suites).

# COMPLETED TASKS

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
