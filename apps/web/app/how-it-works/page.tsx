import type { Metadata } from "next";
import { MarketingShell } from "../components/marketing-shell";

export const metadata: Metadata = { title: "How It Works" };

export default function HowItWorksPage() {
  return (
    <MarketingShell>
      <section className="page-hero">
        <p className="eyebrow">How it works</p>
        <h1>A clear path from enrolment to progress</h1>
      </section>
      <section className="content-section">
        <ol className="steps-list">
          <li>
            <span>1</span>
            <div>
              <h2>Explore</h2>
              <p>Review the programme themes and identify the right pathway.</p>
            </div>
          </li>
          <li>
            <span>2</span>
            <div>
              <h2>Learn</h2>
              <p>Complete structured activities and guided reflections.</p>
            </div>
          </li>
          <li>
            <span>3</span>
            <div>
              <h2>Apply</h2>
              <p>Practise skills with support from a mentor or cohort lead.</p>
            </div>
          </li>
        </ol>
      </section>
    </MarketingShell>
  );
}
