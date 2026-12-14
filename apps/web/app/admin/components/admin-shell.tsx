import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { LogoutButton } from "../../components/logout-button";

interface NavItem {
  label: string;
  href?: string;
  status: string;
  key: string;
}

const navItems: NavItem[] = [
  { key: "home", label: "Dashboard Home", href: "/admin", status: "Active" },
  {
    key: "programmes",
    label: "Programmes & Phases",
    href: "/admin/programmes",
    status: "Active",
  },
  {
    key: "cohorts",
    label: "Cohort Management",
    href: "/admin/cohorts",
    status: "Active",
  },
  {
    key: "students",
    label: "Students",
    href: "/admin/students",
    status: "Active",
  },
  {
    key: "applications",
    label: "Applications",
    href: "/admin/applications",
    status: "Active",
  },
  {
    key: "sessions",
    label: "Sessions & Meet",
    href: "/admin/sessions",
    status: "Active",
  },
  {
    key: "calendar",
    label: "Calendar",
    href: "/admin/calendar",
    status: "Active",
  },
  {
    key: "mentors",
    label: "Mentor Workload",
    href: "/admin/mentors",
    status: "Active",
  },
  {
    key: "documents",
    label: "Documents & Vault",
    href: "/admin/documents",
    status: "Active",
  },
  {
    key: "achievements",
    label: "Achievements",
    href: "/admin/achievements",
    status: "Active",
  },
  {
    key: "scholar-vault",
    label: "Scholar Vault",
    href: "/admin/scholar-vault",
    status: "Active",
  },
  {
    key: "assessments",
    label: "Assessments (T1/T2)",
    href: "/admin/assessments",
    status: "Active",
  },
  {
    key: "payments",
    label: "Payments (§30C)",
    href: "/admin/payments",
    status: "Active",
  },
  {
    key: "notifications",
    label: "Notifications (§14A)",
    href: "/admin/notifications",
    status: "Active",
  },
  {
    key: "audit-trail",
    label: "Audit Trail",
    href: "/admin/audit-trail",
    status: "Active",
  },
  {
    key: "settings",
    label: "Staff & Settings",
    href: "/admin/settings",
    status: "Active",
  },
];

export function AdminShell({
  activeKey,
  principalId,
  eyebrow,
  title,
  badgeText,
  children,
}: {
  activeKey: string;
  principalId: string;
  eyebrow: string;
  title: string;
  badgeText?: string;
  children: ReactNode;
}) {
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
            {navItems.map((item) => {
              const isActive = item.key === activeKey;
              if (item.href) {
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`admin-nav-item ${isActive ? "active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <span>{item.label}</span>
                    <span className="text-[11px] opacity-80">
                      {item.status}
                    </span>
                  </Link>
                );
              }
              return (
                <div
                  key={item.key}
                  className="admin-nav-item opacity-70"
                  aria-disabled="true"
                >
                  <span>{item.label}</span>
                  <span className="text-[11px] opacity-80">{item.status}</span>
                </div>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[var(--on-dark-muted)]/20 pt-4">
          <p className="m-0 text-xs font-semibold text-[var(--on-dark-muted)]">
            Principal ID: {principalId}
          </p>
          <div className="mt-3">
            <LogoutButton />
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="surface-card flex flex-wrap items-center justify-between gap-4 py-5">
          <div>
            <p className="eyebrow m-0">{eyebrow}</p>
            <h1 className="mt-1 text-2xl font-bold text-[var(--brand-navy)] sm:text-3xl">
              {title}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[var(--teal-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-teal)]">
              Role: Administrator
            </span>
            <span className="rounded-full bg-[var(--gold-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-navy)]">
              {badgeText ?? "TOTP Verified"}
            </span>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}
