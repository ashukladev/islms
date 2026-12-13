# TODO's

## Phase 1: Production vertical slice

**Scope:** Six static marketing pages, Better Auth login for pre-provisioned users, an admin dashboard shell, and empty student and mentor landing pages. Target a tested production deployment; install only dependencies needed for this slice and its required tooling.

**Out of scope:** Public registration, invitations, password-reset flow, inquiry submission, custom CMS, live dashboard metrics, and full scholar, mentor, or admin workflows.

### Planning and foundations

### Authentication, authorization, and security

- [ ] Design and obtain approval for Better Auth integration, PostgreSQL/Drizzle schemas and migration SQL, session routing, role assignments, and safe operator-run account provisioning and recovery. Present schema and migration changes before applying them.
- [ ] Provision student, mentor, and admin accounts through a protected operator-run command using Better Auth APIs; prevent passwords and tokens from appearing in Git, logs, command history, or process arguments. No public sign-up or invitation flow.
- [ ] Implement email/password login and logout with same-site, PostgreSQL-backed `httpOnly`, `Secure`, `SameSite` cookies. Validate the specified signed cookie cache against immediate DB-backed revocation on logout, suspension, and role downgrade; resolve and approve any incompatibility before implementation.
- [ ] Enforce global default-deny authentication and role guards, with explicit public-route opt-in. Test unauthenticated and cross-role access; derive the acting principal from the verified session.
- [ ] Require admin TOTP enrollment and verification before any admin resource is accessible. Permit only the narrowly scoped setup flow after password verification; support securely stored recovery codes and audit enrollment, reset, and recovery use.
- [ ] Add server-verified Cloudflare Turnstile to authentication entrypoints and Redis-free dual-layer rate limiting at the reverse proxy and API, including per-IP and per-account login and TOTP limits. Never log credentials, cookies, or verification tokens.
- [ ] Implement the append-only audit trail required by the specs for sensitive auth and administrative actions, with sanitized metadata and no secrets or raw PII. Test relevant audit events and ensure application code cannot update or delete audit rows.

### Marketing and authenticated pages

- [ ] Adapt the desktop-only marketing and admin designs for tablet and mobile while preserving content and accessibility; validate responsive behavior on the implemented pages.
- [ ] Add later marketing and admin feature modules and contracts as needed, preserving API module write boundaries and obtaining database or migration approval before any schema change.
- [ ] Build the static Homepage from the design, including responsive layout and accessible navigation.
- [ ] Build the static About Us page from the design.
- [ ] Build the static Programme — IS Climb page from the design.
- [ ] Build the static Compare All Programmes page from the design.
- [ ] Build the static How It Works page from the design.
- [ ] Build the static Contact Us page with contact information or an email link; do not expose an inquiry submission form.
- [ ] Build the admin login and designed dashboard landing shell. Show honest empty or unavailable states rather than fabricated data; do not expose unfinished admin workflows.
- [ ] Build empty, role-protected landing pages for students and mentors. All three roles can log out; full dashboards remain deferred.

### Verification and production

- [ ] Extend integration and end-to-end suites alongside implemented auth, marketing, and admin features. Extend environment validation and `.env.example` only after approval for each new setting.
- [ ] Add focused unit tests, PostgreSQL 18 Testcontainers/Supertest integration tests, MSW frontend tests, and Playwright critical-flow tests. Cover login/logout, session revocation, role isolation, admin TOTP setup and denial before verification, bot/rate-limit enforcement, audit events, and marketing rendering.
- [ ] At each micro-commit, pass typecheck, Biome lint/format, and affected Vitest tests. Before requesting push or a draft PR, pass the full monorepo build, Vitest, Supertest/Testcontainers, MSW, and Playwright gates.
- [ ] With explicit ops approval, configure non-root multi-stage containers, PostgreSQL 18, same-site reverse proxy with TLS and edge rate limits, health checks, and CI/CD for the VPS. Obtain domains, production accounts, and service configuration securely; never commit secrets.
- [ ] With required approvals, prepare migration and deployment procedures with a pre-migration backup, daily backup retention, restore drill, rollback instructions, and health verification. Apply approved migrations and verify the deployed slice.
- [ ] Request separate human approval before pushing or opening a draft PR. Only a human merges; production release follows the approved human integration and deployment process. Record verification evidence and actual release completion when achieved.

# COMPLETED TASKS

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
