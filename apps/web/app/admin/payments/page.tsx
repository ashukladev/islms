import type { PaymentsOverviewResponse } from "@incepto/contracts";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { fetchApiServer } from "../../../lib/api-server";
import { requirePrincipal } from "../../../lib/auth-server";
import { AdminShell } from "../components/admin-shell";
import { PaymentsView } from "./payments-view";

export const metadata: Metadata = {
  title: "Payments · Admin",
};

export default async function AdminPaymentsPage() {
  const principal = await requirePrincipal(["admin"]);
  if (!principal.twoFactorEnabled) {
    redirect("/setup-2fa");
  }

  const overview = await fetchApiServer<PaymentsOverviewResponse>("/payments");

  return (
    <AdminShell
      activeKey="payments"
      principalId={principal.id}
      eyebrow="FEE & INVOICE TRACKER · /ADMIN/PAYMENTS · §30C"
      title="Payment Management"
    >
      {overview ? (
        <PaymentsView initialOverview={overview} />
      ) : (
        <section className="surface-card">
          <p className="text-sm text-[var(--ink-secondary)]">
            Unable to load payment records.
          </p>
        </section>
      )}
    </AdminShell>
  );
}
