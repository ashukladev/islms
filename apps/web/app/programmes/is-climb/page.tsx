import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "../../components/marketing-shell";
import { PenIcon } from "../../components/pen-icon";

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
      <section className="section-navy py-16 sm:py-24">
        <div className="page-wrap">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-[var(--brand-gold)] px-4 py-1.5 text-[11px] font-bold tracking-wider text-[var(--brand-navy)]">
              ★ MOST POPULAR · RECOMMENDED
            </span>
            <span className="rounded-full border border-[var(--on-dark)] px-4 py-1.5 text-[11px] font-semibold tracking-wider text-[var(--on-dark)]">
              PhD PROGRAMME
            </span>
          </div>

          <div className="mt-7 max-w-3xl">
            <h1 className="text-4xl font-bold text-[var(--on-dark)] sm:text-6xl">
              IS Climb
            </h1>
            <p className="mt-4 font-display text-2xl font-semibold text-[var(--brand-gold)]">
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

          <div className="mt-9 grid max-w-4xl gap-6 rounded-xl border border-[var(--on-dark-muted)]/20 bg-[var(--navy-deep)] px-8 py-7 sm:grid-cols-3 sm:divide-x sm:divide-[var(--on-dark-muted)]/20">
            <div className="text-center">
              <p className="m-0 text-[11px] font-bold tracking-widest text-[var(--on-dark-muted)]">
                SESSIONS
              </p>
              <p className="mt-1 font-display text-3xl font-bold text-[var(--on-dark)]">
                18 sessions
              </p>
              <p className="mt-1 text-xs text-[var(--on-dark-muted)]">
                1-on-1, 60 min each
              </p>
            </div>
            <div className="text-center sm:pl-6">
              <p className="m-0 text-[11px] font-bold tracking-widest text-[var(--on-dark-muted)]">
                DURATION
              </p>
              <p className="mt-1 font-display text-3xl font-bold text-[var(--on-dark)]">
                5–7 months
              </p>
              <p className="mt-1 text-xs text-[var(--on-dark-muted)]">
                Milestone-paced
              </p>
            </div>
            <div className="text-center sm:pl-6">
              <p className="m-0 text-[11px] font-bold tracking-widest text-[var(--brand-gold)]">
                INVESTMENT
              </p>
              <p className="mt-1 font-display text-3xl font-bold text-[var(--on-dark)]">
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
          <ul className="mx-auto mt-10 grid max-w-4xl list-none gap-4 pl-0">
            {deliverables.map((item) => (
              <li
                key={item}
                className="flex items-start gap-4 text-[15px] leading-relaxed text-[var(--ink-primary)]"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 font-bold text-[var(--brand-gold)]"
                >
                  ✦
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Find Your Fit */}
      <section className="section-surface pb-20">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">IS THIS FOR YOU?</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              Find Your Fit
            </h2>
          </div>
          <div className="mx-auto mt-10 grid max-w-5xl gap-7 md:grid-cols-2">
            <article className="rounded-lg border-2 border-[var(--brand-teal)] bg-[var(--card-white)] p-8">
              <h3 className="text-xl font-bold text-[var(--brand-teal)]">
                This programme is right for you if:
              </h3>
              <ul className="mt-6 grid list-none gap-3.5 pl-0 text-[15px] leading-relaxed text-[var(--ink-primary)]">
                {rightFit.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="font-bold text-[var(--brand-teal)]">
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article className="rounded-lg border border-[var(--border-subtle)] bg-[var(--brand-background)] p-8">
              <h3 className="text-xl font-bold text-[var(--ink-muted)]">
                This is not the right fit if:
              </h3>
              <ul className="mt-6 grid list-none gap-3.5 pl-0 text-sm leading-relaxed text-[var(--ink-muted)]">
                {notRightFit.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="font-semibold">✕</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* Trust Block */}
      <section className="bg-[var(--brand-background)] py-14">
        <div className="page-wrap mx-auto grid max-w-5xl gap-6">
          <div className="flex items-start gap-4 rounded-lg border border-[var(--brand-gold)] border-l-[5px] bg-[var(--gold-soft)] px-8 py-7">
            <span
              aria-hidden="true"
              className="text-xl font-bold text-[var(--brand-gold)]"
            >
              ℹ
            </span>
            <div>
              <h3 className="m-0 text-lg font-bold text-[var(--brand-navy)]">
                For parents and sponsors:
              </h3>
              <p className="mt-2 mb-0 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                The ₹35,000 difference between Rise and Climb buys 5 additional
                methodology sessions. For a self-funded student, one lost year
                at a UK or Australian university costs ₹25–40 lakhs in fees and
                living costs. Climb is insurance against that loss.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--dba-comp)] bg-[color-mix(in_srgb,var(--dba-comp)_6%,var(--brand-background))] px-8 py-7">
            <div className="flex items-center gap-3 text-[var(--dba-comp)]">
              <PenIcon name="verified_user" className="h-5 w-5" />
              <h3 className="m-0 text-xl font-bold">
                Academic Integrity — What We Do Not Do
              </h3>
            </div>
            <ul className="mt-4 grid gap-2.5 pl-5 text-sm leading-relaxed text-[var(--ink-primary)]">
              {integrityRedLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Investment */}
      <section className="section-surface section-pad">
        <div className="page-wrap">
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

          <div className="mx-auto mt-10 max-w-[600px] rounded-xl border-2 border-[var(--brand-gold)] bg-[var(--card-white)] p-10">
            <div className="text-center">
              <p className="m-0 font-display text-5xl font-bold text-[var(--brand-navy)]">
                ₹1,10,000
              </p>
              <p className="mt-2 text-sm text-[var(--ink-muted)]">
                List price ₹1,25,000 · Merit Award −₹15,000
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                + GST as applicable (18% exclusive)
              </p>
            </div>

            <div className="my-6 h-px w-full bg-[var(--border-subtle)]" />

            <ul className="grid list-none gap-3 pl-0 text-[15px] text-[var(--ink-primary)]">
              {tuitionInclusions.map((inc) => (
                <li key={inc} className="flex gap-3">
                  <span className="font-bold text-[var(--brand-teal)]">✓</span>
                  <span>{inc}</span>
                </li>
              ))}
            </ul>

            <div className="my-6 h-px w-full bg-[var(--border-subtle)]" />

            <Link className="button button-gold w-full" href="/contact">
              Apply for IS Climb →
            </Link>
            <p className="mt-4 mb-0 text-center text-xs text-[var(--ink-muted)]">
              Payment at offer stage only — not at application.
            </p>
          </div>

          <p className="mx-auto mt-8 max-w-3xl text-center text-sm leading-relaxed text-[var(--ink-muted)]">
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

          <div className="mx-auto mt-10 grid max-w-5xl gap-6 md:grid-cols-3">
            {bundles.map((bundle) => (
              <article
                key={bundle.name}
                className="surface-card flex flex-col justify-between rounded-lg px-6 py-7"
              >
                <div>
                  <h3 className="text-lg font-bold text-[var(--brand-navy)]">
                    {bundle.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                    {bundle.desc}
                  </p>
                  <div className="my-4 h-px w-full bg-[var(--border-subtle)]" />
                  <ul className="grid list-none gap-2.5 pl-0 text-xs text-[var(--ink-secondary)]">
                    {bundle.items.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="font-bold text-[var(--brand-teal)]">
                          ·
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="my-4 h-px w-full bg-[var(--border-subtle)]" />
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display text-2xl font-bold text-[var(--brand-navy)]">
                      {bundle.price}
                    </span>
                    <span className="rounded-full bg-[var(--teal-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-teal)]">
                      {bundle.save}
                    </span>
                  </div>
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
