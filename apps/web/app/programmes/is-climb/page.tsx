import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "../../components/marketing-shell";

export const metadata: Metadata = { title: "IS Climb" };

const deliverables = [
  "Complete, supervisor-ready research question — specific, original, and defensible",
  "Curated shortlist of 8–12 PhD programmes and supervisors matched to your research and profile",
  "Thematic literature map — 30–40 key sources organised by argument, not just listed",
  "Complete PhD research proposal — introduction, background, methodology outline, timeline",
  "Personalised supervisor outreach strategy with 3 cold-email drafts ready to send",
  "Methodology chapter first draft — paradigm, approach, design, and rationale in your voice",
  "Literature review first draft — structured, argumentative, and ready for supervisor critique",
  "Documented research design decisions — why your approach and what alternatives were considered",
  "Year 1 doctoral plan — first 12 months mapped to milestones, reading, and supervision cadence",
  "IS Climb Completion Certificate",
];

const rightFit = [
  "You want to arrive at your PhD programme ahead of your cohort — not catching up",
  "You have heard Year 1 is overwhelming and want a roadmap before you begin",
  "You are applying to research-intensive universities where methodology matters at interview stage",
  "Your supervisor will expect opinions on methodology before your first meeting",
  "You are self-funding and cannot afford to lose a year finding your direction",
];

const notRightFit = [
  "You only need the application stage — IS Rise is faster and lighter",
  "You are already enrolled past Year 1 — IS Crest or IS Soar serves you better",
  "You want someone to write your work — Incepto upholds strict academic integrity",
];

const integrityRedLines = [
  "We do not write your proposal, methodology chapter, thesis, or any academic content. The thinking and writing are yours.",
  "We make no guaranteed admissions claims. University selection committees act independently.",
  "We do not facilitate or condone contract cheating, plagiarism, or academic misconduct of any kind.",
  "All research questions and documents produced in this programme are your sole intellectual property.",
];

const tuitionInclusions = [
  "18 one-to-one sessions — 60 minutes each with your dedicated senior PhD mentor",
  "Scholar Vault access — lifetime archive of resources included for all active scholars",
  "Achievement badges + IS Climb Completion Certificate on programme completion",
  "48-hour asynchronous mentor review turnaround on submitted work",
];

const bundles = [
  {
    name: "Scholar Starter Track",
    desc: "For scholars new to international academia",
    items: [
      "Global Readiness",
      "English for Academic Excellence",
      "Using AI with Confidence and Integrity",
      "Personality & Session Preparation",
    ],
    price: "₹22,000",
    save: "Save ₹6,000",
  },
  {
    name: "Research Edge Track",
    desc: "For scholars who want a sharper research toolkit",
    items: [
      "Digital Research Fluency",
      "Using AI with Confidence and Integrity",
      "Networking & Academic Communication",
      "Time Management for Doctoral Researchers",
    ],
    price: "₹22,000",
    save: "Save ₹3,000",
  },
  {
    name: "Complete Scholar Track",
    desc: "Our most comprehensive doctoral preparation",
    items: [
      "Global Readiness & Academic English",
      "Digital Research Fluency & AI Tools",
      "Academic Communication & Networking",
      "Doctoral Time Management (All 8)",
    ],
    price: "₹38,000",
    save: "Save ₹14,000",
  },
];

export default function IsClimbPage() {
  return (
    <MarketingShell>
      {/* Hero */}
      <section className="section-navy py-16 sm:py-20">
        <div className="page-wrap">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-[var(--brand-gold)] px-3.5 py-1 text-xs font-extrabold tracking-wider text-[var(--brand-navy)]">
              ★ MOST POPULAR · RECOMMENDED
            </span>
            <span className="rounded-full border border-[var(--on-dark-muted)]/40 px-3.5 py-1 text-xs font-bold tracking-wider text-[var(--on-dark)]">
              PhD PROGRAMME
            </span>
          </div>

          <div className="mt-6 max-w-3xl">
            <h1 className="text-4xl font-bold text-[var(--on-dark)] sm:text-6xl">
              IS Climb
            </h1>
            <p className="mt-3 font-display text-2xl font-semibold text-[var(--brand-gold)]">
              Go further. Arrive ready — not just admitted.
            </p>
            <p className="mt-4 text-base leading-relaxed text-[var(--on-dark-muted)]">
              Rise gets you admitted. Climb takes you further. Beyond the
              proposal and the supervisor, doctoral life starts with a
              methodology chapter, a literature review that holds up to
              scrutiny, and a research plan that does not collapse in Year 1.
              Climb adds 5 sessions of early methodology work so you arrive at
              your university not just accepted — but prepared.
            </p>
          </div>

          <div className="grid-3 mt-10 rounded-xl border border-[var(--on-dark-muted)]/20 bg-[var(--navy-deep)] p-6">
            <div>
              <p className="text-xs font-extrabold tracking-widest text-[var(--brand-gold)]">
                SESSIONS
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[var(--on-dark)]">
                18 sessions
              </p>
              <p className="mt-1 text-xs text-[var(--on-dark-muted)]">
                1-on-1, 60 min each
              </p>
            </div>
            <div>
              <p className="text-xs font-extrabold tracking-widest text-[var(--brand-gold)]">
                DURATION
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[var(--on-dark)]">
                5–7 months
              </p>
              <p className="mt-1 text-xs text-[var(--on-dark-muted)]">
                Milestone-paced
              </p>
            </div>
            <div>
              <p className="text-xs font-extrabold tracking-widest text-[var(--brand-gold)]">
                INVESTMENT
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[var(--on-dark)]">
                ₹1,10,000
              </p>
              <p className="mt-1 text-xs text-[var(--on-dark-muted)]">
                After ₹15,000 Merit Award · + GST
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link className="button button-gold" href="/contact">
              Apply for IS Climb →
            </Link>
            <Link
              className="button button-outline-light"
              href="/programmes/compare"
            >
              Compare All Programmes
            </Link>
          </div>
        </div>
      </section>

      {/* Deliverables */}
      <section className="section-surface section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">WHAT YOU WALK AWAY WITH</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              What You Will Have at the End
            </h2>
            <p className="mt-3 text-base text-[var(--ink-secondary)]">
              No vague promises. You leave Climb with ten completed research
              assets that give you a measurable edge over every applicant who
              went it alone.
            </p>
          </div>
          <div className="grid-2 mt-10">
            {deliverables.map((item) => (
              <div
                key={item}
                className="surface-card flex items-start gap-3 py-4"
              >
                <span
                  aria-hidden="true"
                  className="font-bold text-[var(--brand-gold)]"
                >
                  ✦
                </span>
                <p className="m-0 text-sm font-medium leading-relaxed text-[var(--ink-primary)]">
                  {item}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Find Your Fit */}
      <section className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">IS THIS FOR YOU?</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              Find Your Fit
            </h2>
          </div>
          <div className="grid-2 mt-10">
            <article className="surface-card border-2 border-[var(--brand-teal)]">
              <h3 className="text-xl font-bold text-[var(--brand-navy)]">
                This programme is right for you if:
              </h3>
              <ul className="mt-4 grid list-none gap-3 pl-0 text-sm text-[var(--ink-secondary)]">
                {rightFit.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span className="font-extrabold text-[var(--brand-teal)]">
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article className="warm-card">
              <h3 className="text-xl font-bold text-[var(--brand-navy)]">
                This is not the right fit if:
              </h3>
              <ul className="mt-4 grid list-none gap-3 pl-0 text-sm text-[var(--ink-secondary)]">
                {notRightFit.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span className="font-extrabold text-[var(--dba-comp)]">
                      ✕
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          {/* Parent & Sponsor + Academic Integrity */}
          <div className="mt-8 grid gap-5">
            <div className="rounded-xl border border-[var(--brand-gold)] bg-[var(--gold-soft)] p-6">
              <p className="text-sm font-bold text-[var(--brand-navy)]">
                ℹ For parents and sponsors:
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">
                The ₹35,000 difference between Rise and Climb buys 5 additional
                methodology sessions. For a self-funded student, one lost year
                at a UK or Australian university costs ₹25–40 lakhs in fees and
                living costs. Climb is insurance against that loss.
              </p>
            </div>
            <div className="surface-card border-l-4 border-l-[var(--brand-navy)]">
              <h3 className="text-lg font-bold text-[var(--brand-navy)]">
                Academic Integrity — What We Do Not Do
              </h3>
              <ul className="mt-3 grid gap-2 pl-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {integrityRedLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Investment */}
      <section className="section-surface section-pad">
        <div className="page-wrap max-w-3xl">
          <div className="section-header-center">
            <p className="eyebrow">TRANSPARENT TUITION</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              Your Investment
            </h2>
            <p className="mt-2 text-base text-[var(--ink-secondary)]">
              No hidden charges. Payment is issued at offer stage — not at
              application.
            </p>
          </div>

          <div className="surface-card mt-8">
            <p className="font-display text-4xl font-bold text-[var(--brand-navy)]">
              ₹1,10,000
            </p>
            <p className="mt-2 text-sm font-semibold text-[var(--brand-teal)]">
              List price ₹1,25,000 · Merit Award −₹15,000
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              + GST as applicable (18% exclusive)
            </p>

            <ul className="mt-6 grid list-none gap-3 border-t border-[var(--border-subtle)] pt-6 pl-0 text-sm text-[var(--ink-secondary)]">
              {tuitionInclusions.map((inc) => (
                <li key={inc} className="flex gap-2.5">
                  <span className="font-extrabold text-[var(--brand-teal)]">
                    ✓
                  </span>
                  <span>{inc}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-[var(--border-subtle)] pt-6">
              <Link className="button button-gold w-full" href="/contact">
                Apply for IS Climb →
              </Link>
              <p className="mt-3 text-center text-xs text-[var(--ink-muted)]">
                Payment at offer stage only — not at application.
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Already enrolled in IS Rise? Upgrade to Climb for just ₹35,000 — the
            full price difference. Sessions already completed count towards the
            new programme.
          </p>
        </div>
      </section>

      {/* Enhancement Bundles */}
      <section id="enhancements" className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">
              OPTIONAL ADD-ONS · ENROLLED PhD SCHOLARS ONLY
            </p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              Enhancement Bundles
            </h2>
            <p className="mt-2 text-base text-[var(--ink-secondary)]">
              Available during your active programme. Purchased separately — not
              part of the core fee.
            </p>
          </div>

          <div className="grid-3 mt-10">
            {bundles.map((bundle) => (
              <article
                key={bundle.name}
                className="surface-card flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-xl font-bold text-[var(--brand-navy)]">
                    {bundle.name}
                  </h3>
                  <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                    {bundle.desc}
                  </p>
                  <ul className="mt-4 grid gap-2 pl-4 text-xs font-medium text-[var(--ink-primary)]">
                    {bundle.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="mt-6 flex items-baseline justify-between border-t border-[var(--border-subtle)] pt-4">
                  <span className="font-display text-2xl font-bold text-[var(--brand-navy)]">
                    {bundle.price}
                  </span>
                  <span className="rounded-full bg-[var(--gold-soft)] px-2.5 py-1 text-xs font-bold text-[var(--brand-navy)]">
                    {bundle.save}
                  </span>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-[var(--ink-muted)]">
            Individual courses also available from ₹5,000. See Scholar Vault for
            full catalogue.
          </p>
        </div>
      </section>

      {/* Apply Banner */}
      <section className="section-navy-deep section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <div className="gold-rule" />
            <h2 className="text-3xl font-bold text-[var(--on-dark)] sm:text-4xl">
              Ready to arrive at your university prepared?
            </h2>
            <p className="mt-3 text-base text-[var(--on-dark-muted)]">
              Join scholars accepted to leading doctoral programmes across the
              UK, US, Europe, and India.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link className="button button-gold" href="/contact">
                Apply for IS Climb →
              </Link>
              <Link
                className="button button-outline-light"
                href="/programmes/compare"
              >
                Compare All Programmes
              </Link>
            </div>
            <p className="mt-5 text-xs text-[var(--on-dark-muted)]">
              Every applicant has an admissions conversation with a senior
              Incepto mentor before choosing.
            </p>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
