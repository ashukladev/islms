import type { Metadata } from "next";
import { MarketingShell } from "../components/marketing-shell";

export const metadata: Metadata = { title: "About Us" };

export default function AboutPage() {
  return (
    <MarketingShell>
      <section className="page-hero">
        <p className="eyebrow">About Incepto Scholars</p>
        <h1>Purposeful learning, supported progress</h1>
        <p>
          Incepto Scholars creates structured learning experiences that help
          young people translate knowledge into thoughtful action.
        </p>
      </section>
      <section className="content-section">
        <div className="two-column">
          <article>
            <h2>Our approach</h2>
            <p>
              Learning is organised around practical themes, reflection, and
              mentor guidance. Each experience is intended to build confidence
              without separating progress from community.
            </p>
          </article>
          <article>
            <h2>Our commitment</h2>
            <p>
              Clear expectations, inclusive participation, and visible next
              steps help scholars and mentors understand the learning journey.
            </p>
          </article>
        </div>
      </section>
    </MarketingShell>
  );
}
