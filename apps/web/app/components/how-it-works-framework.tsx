"use client";

import { useState } from "react";

const phases = [
  {
    pill: "PHASE 0 · ONBOARDING & GATE",
    colorVar: "var(--phase-0)",
    title: "Foundation, Alignment & Integrity Gate",
    deliverable:
      "Signed Integrity Charter · Baseline Diagnostic · Approved Research Scope",
    phd: "Epistemological framing, research gap identification, target university submission guidelines.",
    dba: "Workplace problem formulation, executive research feasibility, organizational sponsor alignment.",
  },
  {
    pill: "PHASE 1 · CONSTRUCT",
    colorVar: "var(--phase-1)",
    title: "Thematic Literature Review & Conceptual Matrix",
    deliverable:
      "3,000–5,000 Word Thematic Literature Review · Theoretical Framework Matrix",
    phd: "Peer-reviewed journal synthesis, mapping scholarly debates, establishing theoretical contribution.",
    dba: "Applied business literature, executive practice reviews, managerial frameworks and industry models.",
  },
  {
    pill: "PHASE 2 · DEVELOP",
    colorVar: "var(--phase-2)",
    title: "Empirical Methodology & Research Protocol",
    deliverable:
      "Complete Research Design Document · Ethical Approval Strategy · Data Collection Protocols",
    phd: "Methodological rigor (qual/quant/mixed), ontological assumptions, sampling strategy, validity tests.",
    dba: "Action research, case study methodology, executive interviews, internal company data governance.",
  },
  {
    pill: "PHASE 3 · INTEGRATE",
    colorVar: "var(--phase-3)",
    title: "Proposal Synthesis & Supervisor Outreach",
    deliverable:
      "Full Formatted Research Proposal (10k–15k words) · Cold Supervisor Pitch Letters · CV Polish",
    phd: "Academic CV, targeting specific lab directors and department supervisors across UK/EU/US/India.",
    dba: "Executive portfolio, professional bio, business school admissions essays, employer sponsorship alignment.",
  },
  {
    pill: "PHASE 4 · FINALISE",
    colorVar: "var(--phase-4)",
    title: "Mock Viva Defense & University Submission",
    deliverable:
      "Polished Final Submission · Mock Viva/Interview Recording · University Acceptance Offer",
    phd: "2 Full mock supervisor defense panels, handling aggressive methodological questioning, committee revision.",
    dba: "Executive admissions interview prep, articulating ROI of doctoral research to university business panels.",
  },
];

export function HowItWorksFramework() {
  const [track, setTrack] = useState<"phd" | "dba">("phd");

  return (
    <>
      <div className="mt-6 flex justify-center">
        <div
          className="inline-flex rounded-full bg-[var(--brand-surface)] p-1"
          role="tablist"
          aria-label="Doctoral track architecture"
        >
          <button
            type="button"
            role="tab"
            aria-selected={track === "phd"}
            onClick={() => setTrack("phd")}
            className={`cursor-pointer rounded-md px-5 py-2.5 text-sm font-bold transition-colors ${
              track === "phd"
                ? "bg-[var(--card-white)] text-[var(--brand-navy)] shadow-xs"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            PhD Track (Rise · Climb · Crest · Soar)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={track === "dba"}
            onClick={() => setTrack("dba")}
            className={`cursor-pointer rounded-md px-5 py-2.5 text-sm font-bold transition-colors ${
              track === "dba"
                ? "bg-[var(--card-white)] text-[var(--brand-navy)] shadow-xs"
                : "text-[var(--ink-secondary)]"
            }`}
          >
            Executive DBA Track (Focus · Comp)
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-5">
        {phases.map((phase) => (
          <article
            key={phase.pill}
            className="surface-card border-l-4"
            style={{ borderLeftColor: phase.colorVar }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="inline-block rounded-full px-3 py-1 text-xs font-extrabold tracking-wider text-[var(--brand-navy)]"
                style={{
                  backgroundColor: `color-mix(in srgb, ${phase.colorVar} 18%, var(--brand-background))`,
                }}
              >
                {phase.pill}
              </span>
            </div>
            <h3 className="mt-3 text-2xl font-bold text-[var(--brand-navy)]">
              {phase.title}
            </h3>
            <p className="mt-2 text-xs font-bold tracking-wider text-[var(--brand-teal)]">
              KEY DELIVERABLE:{" "}
              <span className="font-semibold text-[var(--ink-primary)]">
                {phase.deliverable}
              </span>
            </p>
            <div className="grid-2 mt-4">
              <div
                className={`rounded-lg border p-4 ${
                  track === "phd"
                    ? "border-[var(--brand-navy)] bg-[var(--brand-background)]"
                    : "border-[var(--border-subtle)] bg-[var(--brand-background)] opacity-75"
                }`}
              >
                <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--brand-navy)]">
                  PhD Track Focus
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {phase.phd}
                </p>
              </div>
              <div
                className={`rounded-lg border p-4 ${
                  track === "dba"
                    ? "border-[var(--brand-navy)] bg-[var(--brand-background)]"
                    : "border-[var(--border-subtle)] bg-[var(--brand-background)] opacity-75"
                }`}
              >
                <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--brand-teal)]">
                  Executive DBA Track Focus
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {phase.dba}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
