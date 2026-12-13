import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "../../components/marketing-shell";

export const metadata: Metadata = { title: "IS Climb" };

export default function IsClimbPage() {
  return (
    <MarketingShell>
      <section className="page-hero">
        <p className="eyebrow">Programme</p>
        <h1>IS Climb</h1>
        <p>
          A guided programme for building self-awareness, communication,
          resilience, and responsible leadership habits.
        </p>
        <Link className="button button-primary" href="/programmes/compare">
          Compare programmes
        </Link>
      </section>
      <section className="content-section">
        <h2>Programme themes</h2>
        <div className="card-grid">
          {[
            "Know Yourself",
            "Communicate Clearly",
            "Work with Others",
            "Lead with Purpose",
          ].map((theme) => (
            <article className="feature-card" key={theme}>
              <h3>{theme}</h3>
              <p>
                Structured learning prompts, exercises, and mentor reflection.
              </p>
            </article>
          ))}
        </div>
      </section>
    </MarketingShell>
  );
}
