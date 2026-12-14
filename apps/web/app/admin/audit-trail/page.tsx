import type { AuditTrailResponse } from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";

export const metadata: Metadata = {
  title: "Audit Trail · Admin",
};

export default async function AdminAuditTrailPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const { search } = await searchParams;
  const query = search?.trim()
    ? `/audit-logs?search=${encodeURIComponent(search.trim())}`
    : "/audit-logs";
  const auditData = await fetchApiServer<AuditTrailResponse>(query);

  return (
    <AdminShell
      activeKey="audit-trail"
      principalId={principal.id}
      eyebrow="APPEND-ONLY LOG · /ADMIN/AUDIT-TRAIL"
      title="Audit Trail"
    >
      <div className="space-y-4">
        <form method="GET" className="surface-card flex flex-wrap gap-3">
          <input
            name="search"
            defaultValue={search ?? ""}
            placeholder="Filter by action or target type…"
            className="flex-1 rounded border bg-white px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-[var(--brand-navy)] px-4 py-2 text-xs font-bold text-white"
          >
            Search
          </button>
        </form>

        <section className="surface-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] uppercase text-[var(--ink-secondary)]">
                <th className="py-2 pr-4">Timestamp</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">Actor</th>
                <th className="py-2 pr-4">Target</th>
                <th className="py-2">Metadata</th>
              </tr>
            </thead>
            <tbody>
              {!auditData || auditData.items.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-6 text-center text-[var(--ink-secondary)]"
                  >
                    No audit entries found.
                  </td>
                </tr>
              ) : (
                auditData.items.map((entry) => (
                  <tr
                    key={entry.id}
                    className="border-b border-[var(--border-subtle)]/60"
                  >
                    <td className="py-2.5 pr-4 whitespace-nowrap">
                      {new Date(entry.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-bold text-[var(--brand-navy)]">
                      {entry.action}
                    </td>
                    <td className="py-2.5 pr-4">
                      {entry.actorName ?? "System"} ({entry.actorRole ?? "—"})
                    </td>
                    <td className="py-2.5 pr-4">
                      {entry.targetType ?? "—"} {entry.targetId ?? ""}
                    </td>
                    <td className="py-2.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                      {entry.metadata ? JSON.stringify(entry.metadata) : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      </div>
    </AdminShell>
  );
}
