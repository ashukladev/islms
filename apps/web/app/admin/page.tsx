import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { requirePrincipal } from "../../lib/auth-server";
import { LogoutButton } from "../components/logout-button";

export const metadata: Metadata = { title: "Admin Dashboard" };

const sidebarItems = [
  { label: "Dashboard Home", status: "Active", active: true },
  { label: "Students", status: "Phase 2", active: false },
  { label: "Pipeline Board", status: "Phase 2", active: false },
  { label: "Session Log", status: "Phase 2", active: false },
  { label: "Reports & Export", status: "Phase 2", active: false },
  { label: "Content & CMS", status: "Phase 2", active: false },
  { label: "Settings & RBAC", status: "Phase 2", active: false },
  { label: "Audit Log", status: "Phase 2", active: false },
];

const pipelineStages = [
  "1·Enquiry",
  "2·Submitted",
  "3·T1 Done",
  "4·Call Booked",
  "5·T2 Done",
  "6·Offer Made",
  "7·Enrolled",
  "8·Active",
  "9·Done",
  "10·Def",
  "11·Withdr",
  "12·No Offer",
];

const quickOperations = [
  "+ Session Log (IST)",
  "Tier 1 / Tier 2 Assessment",
  "Send Admission Offer (T5)",
  "Reports & Export (CSV)",
];

export default async function AdminPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Admin navigation">
        <div>
          <div className="pen-login-logo-plate">
            <Image
              src="/Incepto_Logo_Attached.png"
              alt="Incepto Scholars"
              width={184}
              height={60}
              priority
            />
          </div>
          <p className="mt-4 text-xs font-extrabold tracking-widest text-[var(--brand-gold)]">
            ADMIN OPERATIONS CONSOLE
          </p>
          <nav className="admin-nav-list" aria-label="Admin sections">
            {sidebarItems.map((item) => (
              <div
                key={item.label}
                className={`admin-nav-item ${item.active ? "active" : ""}`}
                aria-current={item.active ? "page" : undefined}
              >
                <span>{item.label}</span>
                <span className="text-[11px] opacity-80">{item.status}</span>
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-[var(--on-dark-muted)]/20 pt-4">
          <p className="m-0 text-xs font-semibold text-[var(--on-dark-muted)]">
            Principal ID: {principal.id}
          </p>
          <div className="mt-3">
            <LogoutButton />
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="surface-card flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="eyebrow m-0">INTERNAL OPERATIONS · /ADMIN</p>
            <h1 className="mt-1 text-2xl font-bold text-[var(--brand-navy)] sm:text-3xl">
              Dashboard Home
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[var(--teal-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-teal)]">
              Role: Administrator
            </span>
            <span className="rounded-full bg-[var(--gold-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-navy)]">
              TOTP 2FA Verified ✓
            </span>
          </div>
        </header>

        {/* 12-Stage Pipeline Summary */}
        <section className="surface-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-[var(--brand-navy)]">
              12-Stage Application Pipeline Summary
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-[var(--brand-surface)] px-2.5 py-1 text-[var(--brand-navy)]">
                PhD: 0
              </span>
              <span className="badge-dba-focus rounded-full px-2.5 py-1">
                DBA Focus: 0
              </span>
              <span className="badge-dba-comp rounded-full px-2.5 py-1">
                DBA Comp: 0
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {pipelineStages.map((stage) => (
              <div key={stage} className="warm-card p-3.5">
                <p className="m-0 font-display text-2xl font-bold text-[var(--brand-navy)]">
                  0
                </p>
                <p className="mt-1 text-xs font-semibold text-[var(--ink-secondary)]">
                  {stage}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-[var(--ink-muted)]">
            No pipeline records are configured in Phase 1. Live stage counts
            will appear after admissions and cohort workflows are enabled.
          </p>
        </section>

        {/* Alerts & Audit Feed */}
        <div className="grid-2">
          <section className="surface-card">
            <h2 className="text-xl font-bold text-[var(--brand-navy)]">
              Action Alerts (SLA Breaches)
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              No SLA alerts are active. Student profile, session log, and Tier 2
              assessment workflows are deferred beyond Phase 1.
            </p>
          </section>

          <section className="surface-card">
            <h2 className="text-xl font-bold text-[var(--brand-navy)]">
              Recent Activity Feed (Audit Trail)
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Authentication and 2FA mutations are recorded in PostgreSQL{" "}
              <code className="font-mono text-xs">audit_logs</code>. The
              searchable audit feed UI is deferred to Phase 2.
            </p>
          </section>
        </div>

        {/* Workload & Quick Operations */}
        <div className="grid-2">
          <section className="surface-card">
            <h2 className="text-xl font-bold text-[var(--brand-navy)]">
              Admin &amp; Mentor Workload
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              No cohort or mentee assignments are configured in Phase 1.
            </p>
          </section>

          <section className="surface-card">
            <h2 className="text-xl font-bold text-[var(--brand-navy)]">
              Quick Operations
            </h2>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {quickOperations.map((op) => (
                <button
                  key={op}
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--brand-background)] px-3.5 py-2.5 text-left text-xs font-bold text-[var(--ink-muted)]"
                >
                  {op} (Unavailable in Phase 1)
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
