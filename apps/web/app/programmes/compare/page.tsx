import type { Metadata } from "next";
import { Suspense } from "react";
import { CompareProgrammesTable } from "../../components/compare-programmes-table";
import { MarketingShell } from "../../components/marketing-shell";

export const metadata: Metadata = { title: "Compare Programmes" };

export default function CompareProgrammesPage() {
  return (
    <MarketingShell>
      <section className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">PROGRAMME COMPARISON</p>
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-[var(--brand-navy)] sm:text-5xl">
              Find the programme that fits your journey.
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-[var(--ink-secondary)]">
              Same mentor credentials across all programmes. What changes is
              depth, scope, and duration.
            </p>
          </div>

          <Suspense fallback={null}>
            <CompareProgrammesTable />
          </Suspense>
        </div>
      </section>
    </MarketingShell>
  );
}
