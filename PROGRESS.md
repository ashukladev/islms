# TODO's

## Phase 1: Production vertical slice

**Scope:** Six static marketing pages, Better Auth login for pre-provisioned users, an admin dashboard shell, and empty student and mentor landing pages. Target a tested production deployment; install only dependencies needed for this slice and its required tooling.

**Out of scope:** Public registration, invitations, password-reset flow, inquiry submission, custom CMS, live dashboard metrics, and full scholar, mentor, or admin workflows.

### Planning and foundations

- [ ] After a human integrates this documentation into `develop` as appropriate, create a new typed phase branch from `develop` (for example, `feat/phase-1-vertical-slice`). Keep each subtask in separate green Conventional micro-commits.
- [ ] Obtain approval for a Phase 1 implementation plan and for each applicable dependency, schema/migration, auth/security, environment, ops/CI, specification/ADR, and push/PR change before acting. Record architectural decisions in the canonical specs or an ADR with explicit approval.
- [ ] Review the six marketing designs and admin login/dashboard in `incepto.pen`, including responsive behavior and assets. Resolve access to the currently untracked design and assets for the phase branch without silently adding them to the documentation branch.
- [ ] Scaffold the Bun/Turborepo workspace, Next.js web app, NestJS API, and shared packages needed by the slice. Enforce the package dependency boundaries and update `agents/project.index.json` as structures are added.
- [ ] Select and justify only the dependencies needed for the slice and required quality gates, including license and runtime/bundle impact; obtain approval before modifying manifests or installing them.
- [ ] Set up TypeScript, shared Zod contracts and environment validation, Biome, Lefthook/commitlint, and the required test commands. Document required configuration in `.env.example` without committing secrets; obtain environment and dependency approvals first.

### Authentication, authorization, and security

- [ ] Design and obtain approval for Better Auth integration, PostgreSQL/Drizzle schemas and migration SQL, session routing, role assignments, and safe operator-run account provisioning and recovery. Present schema and migration changes before applying them.
- [ ] Provision student, mentor, and admin accounts through a protected operator-run command using Better Auth APIs; prevent passwords and tokens from appearing in Git, logs, command history, or process arguments. No public sign-up or invitation flow.
- [ ] Implement email/password login and logout with same-site, PostgreSQL-backed `httpOnly`, `Secure`, `SameSite` cookies. Validate the specified signed cookie cache against immediate DB-backed revocation on logout, suspension, and role downgrade; resolve and approve any incompatibility before implementation.
- [ ] Enforce global default-deny authentication and role guards, with explicit public-route opt-in. Test unauthenticated and cross-role access; derive the acting principal from the verified session.
- [ ] Require admin TOTP enrollment and verification before any admin resource is accessible. Permit only the narrowly scoped setup flow after password verification; support securely stored recovery codes and audit enrollment, reset, and recovery use.
- [ ] Add server-verified Cloudflare Turnstile to authentication entrypoints and Redis-free dual-layer rate limiting at the reverse proxy and API, including per-IP and per-account login and TOTP limits. Never log credentials, cookies, or verification tokens.
- [ ] Implement the append-only audit trail required by the specs for sensitive auth and administrative actions, with sanitized metadata and no secrets or raw PII. Test relevant audit events and ensure application code cannot update or delete audit rows.

### Marketing and authenticated pages

- [ ] Build the static Homepage from the design, including responsive layout and accessible navigation.
- [ ] Build the static About Us page from the design.
- [ ] Build the static Programme — IS Climb page from the design.
- [ ] Build the static Compare All Programmes page from the design.
- [ ] Build the static How It Works page from the design.
- [ ] Build the static Contact Us page with contact information or an email link; do not expose an inquiry submission form.
- [ ] Build the admin login and designed dashboard landing shell. Show honest empty or unavailable states rather than fabricated data; do not expose unfinished admin workflows.
- [ ] Build empty, role-protected landing pages for students and mentors. All three roles can log out; full dashboards remain deferred.

### Verification and production

- [ ] Add focused unit tests, PostgreSQL 18 Testcontainers/Supertest integration tests, MSW frontend tests, and Playwright critical-flow tests. Cover login/logout, session revocation, role isolation, admin TOTP setup and denial before verification, bot/rate-limit enforcement, audit events, and marketing rendering.
- [ ] At each micro-commit, pass typecheck, Biome lint/format, and affected Vitest tests. Before requesting push or a draft PR, pass the full monorepo build, Vitest, Supertest/Testcontainers, MSW, and Playwright gates.
- [ ] With explicit ops approval, configure non-root multi-stage containers, PostgreSQL 18, same-site reverse proxy with TLS and edge rate limits, health checks, and CI/CD for the VPS. Obtain domains, production accounts, and service configuration securely; never commit secrets.
- [ ] With required approvals, prepare migration and deployment procedures with a pre-migration backup, daily backup retention, restore drill, rollback instructions, and health verification. Apply approved migrations and verify the deployed slice.
- [ ] Request separate human approval before pushing or opening a draft PR. Only a human merges; production release follows the approved human integration and deployment process. Record verification evidence and actual release completion when achieved.

# COMPLETED TASKS

- [x] Document the project overview, target stack, architecture, and planned workspace in `README.md`.
- [x] Establish the root agent guardrails and canonical specifications, including security, testing, deployment, and architecture decisions.
- [x] Update the canonical specifications to require a new phase-named branch per phase and separate micro-commits for its subtasks.
