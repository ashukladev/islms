import type { Metadata } from "next";
import Link from "next/link";
import { HowItWorksFramework } from "../components/how-it-works-framework";
import { MarketingShell } from "../components/marketing-shell";

export const metadata: Metadata = { title: "How It Works" };

const admissionsSteps = [
  {
    num: "1",
    title: "Check Your Readiness",
    sla: "4 Min · Online Form",
    body: "Complete our short research profile. We assess your academic background, research topic clarity, and target universities without requiring formal transcripts up front.",
    points: [
      "✓ 8 diagnostic questions",
      "✓ Zero application fees",
      "✓ No transcripts needed",
    ],
  },
  {
    num: "2",
    title: "Live Diagnostic Reveal",
    sla: "30 Min · Zoom / Meet",
    body: "Attend a 1-on-1 discovery call with an academic advisor. We reveal your personalized Readiness Radar (score across Literature, Methodology, Framing) live on screen.",
    points: [
      "✓ Honest critique & review",
      "✓ Clear gaps identified",
      "✓ Zero pressure to enroll",
    ],
  },
  {
    num: "3",
    title: "Personalised Offer",
    sla: "Within 2–4 Hours",
    body: "If accepted, you receive an official offer email recommending one of our 6 programmes, detailing exact session counts, timeline, and applicable Merit Award.",
    points: [
      "✓ Locked pricing (pre-GST)",
      "✓ Guaranteed session count",
      "✓ Merit Award (up to ₹30k)",
    ],
  },
  {
    num: "4",
    title: "Doctoral Matching",
    sla: "Within 48 Hours",
    body: "We match you with a doctoral scholar whose subject expertise and university pedigree align directly with your research field. You receive your digital pack and portal credentials.",
    points: [
      "✓ Matched by discipline",
      "✓ Scholar Vault orientation",
      "✓ Direct WhatsApp line",
    ],
  },
  {
    num: "5",
    title: "Phase 0 Integrity Gate",
    sla: "Mandatory Prerequisite",
    body: "Before Phase 1 research begins, you complete our Academic Integrity Module and sign the Incepto Ethical Charter. Once approved, Phase 1 unlocks and your Certificate is issued.",
    points: [
      "✓ Plagiarism prevention",
      "✓ AI usage ethics charter",
      "✓ Induction Certificate",
    ],
  },
];

const inclusions = [
  {
    title: "Dedicated Doctoral Mentors",
    desc: "Real scholars with doctorates from institutions like Cranfield University and MDI Gurgaon—never junior TAs or automated chatbots.",
  },
  {
    title: "Customized Milestone Roadmap",
    desc: "A tailored phase-by-phase timeline calibrated to your work schedule, research topic, and target university deadlines.",
  },
  {
    title: "Actionable Written Annotations",
    desc: "In-depth, margin-level line edits and structural critique on every word you write between live sessions.",
  },
  {
    title: "Scholar Vault Access",
    desc: "Gated access to proven doctoral templates, supervisor outreach matrices, literature frameworks, and recorded workshops.",
  },
  {
    title: "Direct Mentor WhatsApp Line",
    desc: "Asynchronous messaging support for urgent methodological questions between scheduled live sessions.",
  },
];

const redLines = [
  {
    title: "No Ghostwriting or Work Done For You",
    desc: "We never write your proposal, papers, or thesis. You own your scholarship completely; your mentor guides, challenges, and refines.",
  },
  {
    title: "No Guaranteed Admissions Promises",
    desc: "Any service promising guaranteed doctoral admissions is fraudulent. We build world-class candidate profiles, but final decisions belong to university committees.",
  },
  {
    title: "No Generic Group Webinars",
    desc: "We never substitute mass lectures for your allocated 1-on-1 private mentoring sessions with your dedicated scholar.",
  },
  {
    title: "No Artificial Discount Timers or Sales Haggling",
    desc: "Transparent, locked pricing backed by legitimate Merit Awards. No pressure tactics, fake countdowns, or variable broker quotes.",
  },
];

export default function HowItWorksPage() {
  return (
    <MarketingShell>
      {/* Hero */}
      <section className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow-pill">THE INCEPTO METHODOLOGY</p>
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-[var(--brand-navy)] sm:text-5xl">
              From First Enquiry to Doctoral Candidacy. Transparent, Rigorous,
              1-on-1.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-[var(--ink-secondary)]">
              Doctoral research cannot be outsourced or automated. We guide
              ambitious scholars through a proven 5-phase research
              architecture—pairing you with doctoral mentors who have already
              walked the path.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <a className="button button-navy" href="#admissions-journey">
                1. The Admissions Journey ↓
              </a>
              <a
                className="button button-outline-navy"
                href="#mentoring-framework"
              >
                2. The Mentoring Framework ↓
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Stage 1: Admissions Journey */}
      <section id="admissions-journey" className="section-white section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">STAGE 1 — HOW YOU JOIN</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              A Transparent Path Built on Academic Fit, Not Sales Pitches
            </h2>
            <p className="mt-3 text-base text-[var(--ink-secondary)]">
              We do not accept every applicant. We only make an offer when our
              doctoral mentors are convinced we can help you submit a winning
              proposal.
            </p>
          </div>
          <div className="grid-5 mt-10">
            {admissionsSteps.map((step) => (
              <article key={step.num} className="warm-card flex flex-col">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--brand-navy)] text-xs font-extrabold text-[var(--brand-gold)]">
                  {step.num}
                </span>
                <h3 className="mt-3 text-lg font-bold text-[var(--brand-navy)]">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs font-bold text-[var(--brand-teal)]">
                  {step.sla}
                </p>
                <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {step.body}
                </p>
                <ul className="mt-4 grid list-none gap-1.5 pl-0 text-xs font-semibold text-[var(--brand-navy)]">
                  {step.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Stage 2: 5-Phase Doctoral Research Architecture */}
      <section id="mentoring-framework" className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">STAGE 2 — HOW WE MENTOR</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              The 5-Phase Doctoral Research Architecture
            </h2>
            <p className="mt-3 text-base text-[var(--ink-secondary)]">
              A structured, milestone-gated progression that transforms
              ambiguous research aspirations into defended proposals and
              admissions acceptances.
            </p>
          </div>
          <HowItWorksFramework />
        </div>
      </section>

      {/* Session Mechanics */}
      <section className="section-white section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">PEDAGOGICAL RIGOR</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              How 1-on-1 Mentoring Runs in Practice
            </h2>
            <p className="mt-3 text-base text-[var(--ink-secondary)]">
              No generic webinars, no automated AI critique. Every session is an
              intensive 60-minute scholarly consultation.
            </p>
          </div>
          <div className="grid-3 mt-10">
            <article className="warm-card">
              <p className="text-xs font-extrabold tracking-widest text-[var(--brand-teal)]">
                STEP 1 · 48H PRIOR
              </p>
              <h3 className="mt-2 text-xl font-bold text-[var(--brand-navy)]">
                Draft Submission &amp; Mentor Markup
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                You upload your latest chapter, literature synthesis, or
                proposal draft to your student portal 48 hours before the
                scheduled call. Your mentor reviews and marks up specific
                line-edits.
              </p>
            </article>
            <article className="warm-card">
              <p className="text-xs font-extrabold tracking-widest text-[var(--brand-teal)]">
                STEP 2 · SCHEDULED CALL
              </p>
              <h3 className="mt-2 text-xl font-bold text-[var(--brand-navy)]">
                Live Academic Consultation
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                You meet 1-on-1 on private video call. We do not teach generic
                slides; we work directly inside your manuscript—dissecting
                arguments, challenging assumptions, and solving methodological
                roadblocks.
              </p>
            </article>
            <article className="warm-card">
              <p className="text-xs font-extrabold tracking-widest text-[var(--brand-teal)]">
                STEP 3 · 24H POST
              </p>
              <h3 className="mt-2 text-xl font-bold text-[var(--brand-navy)]">
                Session Synthesis &amp; Portal Record
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Within 24 hours, detailed written feedback and action items are
                published to your Student Dashboard. Every session is logged
                with concrete milestones for the next sprint.
              </p>
            </article>
          </div>

          <div className="mt-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--teal-soft)] p-6">
            <p className="text-xs font-extrabold tracking-widest text-[var(--brand-teal)]">
              ACADEMIC GOVERNANCE
            </p>
            <h3 className="mt-2 text-2xl font-bold text-[var(--brand-navy)]">
              Dual-Note Academic Governance System
            </h3>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">
              To ensure complete academic transparency while protecting mentor
              supervision rigor, our platform enforces a strict dual-note
              protocol. Following every session, the mentor logs:
            </p>
            <div className="grid-2 mt-5">
              <div className="surface-card">
                <h4 className="text-base font-bold text-[var(--brand-navy)]">
                  1. Student Feedback Record (Portal-Visible)
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Published directly to your student portal—covering tactical
                  revisions, annotated reading assignments, and milestone
                  deadlines for your next research sprint.
                </p>
              </div>
              <div className="surface-card">
                <h4 className="text-base font-bold text-[var(--brand-navy)]">
                  2. Internal Mentor Audit (Director-Confidential)
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  A confidential progress evaluation submitted directly to the
                  Incepto Academic Director ensuring program pacing, methodology
                  rigor, and supervisor alignment.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ethics & Inclusions */}
      <section className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">ETHICAL CODE &amp; STANDARDS</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              What Every Programme Includes. And What We Never Do.
            </h2>
            <p className="mt-3 text-base text-[var(--ink-secondary)]">
              Doctoral standards demand uncompromising academic integrity. We
              establish clear boundaries from day one.
            </p>
          </div>
          <div className="grid-2 mt-10">
            <article className="surface-card border-[var(--brand-teal)]">
              <h3 className="text-lg font-bold text-[var(--brand-navy)]">
                EVERY INCEPTO PROGRAMME INCLUDES
              </h3>
              <ul className="mt-4 grid list-none gap-4 pl-0">
                {inclusions.map((item) => (
                  <li key={item.title} className="flex gap-3">
                    <span className="font-extrabold text-[var(--brand-teal)]">
                      ✓
                    </span>
                    <div>
                      <p className="m-0 text-sm font-bold text-[var(--brand-navy)]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </article>

            <article className="surface-card">
              <h3 className="text-lg font-bold text-[var(--brand-navy)]">
                WHAT WE NEVER DO (OUR ETHICAL CHARTER)
              </h3>
              <ul className="mt-4 grid list-none gap-4 pl-0">
                {redLines.map((item) => (
                  <li key={item.title} className="flex gap-3">
                    <span className="font-extrabold text-[var(--dba-comp)]">
                      ✕
                    </span>
                    <div>
                      <p className="m-0 text-sm font-bold text-[var(--brand-navy)]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="section-pad">
        <div className="page-wrap">
          <div className="section-navy rounded-2xl border border-[var(--brand-gold)] p-10 sm:p-14">
            <div className="section-header-center">
              <p className="eyebrow">READY TO BEGIN?</p>
              <h2 className="text-3xl font-bold text-[var(--on-dark)] sm:text-4xl">
                Not Sure If You&apos;re Ready for a PhD or DBA? You&apos;re
                Probably Closer Than You Think.
              </h2>
              <p className="mt-3 text-base text-[var(--on-dark-muted)]">
                Reach out to our academic office to discuss your background,
                what&apos;s working in your favor, and what to work on next.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Link className="button button-gold" href="/contact">
                  → Check My PhD / DBA Readiness
                </Link>
                <Link
                  className="button button-outline-light"
                  href="/programmes/compare"
                >
                  Compare All Programmes
                </Link>
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-6 text-xs font-semibold text-[var(--brand-gold)]">
                <span>✓ 4-Minute Diagnostic</span>
                <span>✓ No Application Fee</span>
                <span>✓ Zero Commitment or Judgment</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
