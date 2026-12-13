import type { Metadata } from "next";
import { MarketingShell } from "../../components/marketing-shell";

export const metadata: Metadata = { title: "Compare Programmes" };

export default function CompareProgrammesPage() {
  return (
    <MarketingShell>
      <section className="page-hero">
        <p className="eyebrow">Programme options</p>
        <h1>Compare all programmes</h1>
        <p>
          Choose the learning pathway that best matches the scholar&apos;s
          stage, goals, and support needs.
        </p>
      </section>
      <section className="content-section">
        <table className="comparison-table" aria-label="Programme comparison">
          <thead>
            <tr className="comparison-row comparison-heading">
              <th scope="col">Programme</th>
              <th scope="col">Focus</th>
              <th scope="col">Format</th>
            </tr>
          </thead>
          <tbody>
            <tr className="comparison-row">
              <th scope="row">IS Climb</th>
              <td>Leadership foundations</td>
              <td>Mentored learning pathway</td>
            </tr>
          </tbody>
        </table>
        <p className="muted">
          Additional programme options will appear here when they are approved.
        </p>
      </section>
    </MarketingShell>
  );
}
