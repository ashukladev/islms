import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "../components/marketing-shell";

export const metadata: Metadata = { title: "About Us" };

const problemCards = [
  {
    trap: "COMMON TRAP 01",
    quote: "“Just watch these YouTube videos and join our community.”",
    reality:
      "Generic content doesn't know your research idea, your background, or your target university. It can't tell you which supervisor is right for you, or why your research gap isn't working.",
    answer:
      "Every Incepto student has a dedicated mentor who knows their work personally. Every session is built around your research — not a fixed syllabus.",
  },
  {
    trap: "COMMON TRAP 02",
    quote: "“Here are 200 resources. Good luck.”",
    reality:
      "Information overload is as dangerous as no information. Candidates drown in PDFs, links, and checklists — and still don't know what to do first, or next.",
    answer:
      "The Incepto PhD Journey Framework gives you a 7-phase GPS-style roadmap. At every stage, you know exactly what to do, why it matters, and what comes next.",
  },
  {
    trap: "COMMON TRAP 03",
    quote: "“Come to our group webinar on Saturday.”",
    reality:
      "Group sessions can't give you feedback on your specific proposal, your personal statement, or your shortlist of supervisors. You leave with notes — not progress.",
    answer:
      "Every Incepto session is live and 1-on-1. Your mentor reads your work before the session and comes prepared. You leave each session with something done — not just something learned.",
  },
];

const beliefs = [
  {
    num: "01",
    title: "Structure is a form of care.",
    body: "A doctoral journey without a clear framework isn't freeing — it's frightening. Incepto's structured programme isn't bureaucratic. It's a gift. When you know exactly where you are and what comes next, you can focus all your energy on doing the work.",
  },
  {
    num: "02",
    title: "Mentorship only works when it's personal.",
    body: "The moment a mentor is assigned to fifty students, they stop being a mentor. They become a broadcaster. At Incepto, every mentor relationship is one-to-one, sustained, and specific.",
  },
  {
    num: "03",
    title: "The right candidate deserves the right outcome.",
    body: "We are not in the business of getting anyone into a PhD. We are in the business of getting the right people into the right programmes. Our admissions process exists because we only take students we believe we can genuinely help.",
  },
  {
    num: "04",
    title: "Excellence is the only standard.",
    body: "From the universities our students target to the quality of the feedback they receive, Incepto operates at one level: world-class. We are not the cheapest option. We are the option that works.",
  },
];

export default function AboutPage() {
  return (
    <MarketingShell>
      <section className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">ABOUT INCEPTO SCHOLARS</p>
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-[var(--brand-navy)] sm:text-5xl">
              We Exist Because Someone Should Have Done This Sooner.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-[var(--ink-secondary)]">
              Incepto Scholars was built by doctoral scholars who went through
              exactly what you&apos;re facing — and who know how much difference
              the right guidance makes.
            </p>
            <div className="gold-rule" />
          </div>
        </div>
      </section>

      <section className="section-white section-pad">
        <div className="page-wrap grid-2 items-start">
          <div className="grid gap-4">
            <p className="eyebrow m-0">OUR STORY</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)]">
              Built from the Inside Out.
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              Incepto Scholars was founded by two doctoral scholars who between
              them hold PhDs and doctorates from some of the world&apos;s most
              respected research universities — Cranfield University and MDI
              Gurgaon. They didn&apos;t study at these institutions. They earned
              their doctorates there.
            </p>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              After years of mentoring students informally, they realised the
              same pattern was repeating: brilliant, capable candidates were
              failing their applications not for lack of intelligence, but for
              lack of structure.
            </p>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              So they built what they wished had existed when they were
              applying: a dedicated mentor, a clear roadmap, and a framework
              that turns a daunting journey into a navigable one.
            </p>
            <blockquote className="m-0 border-l-4 border-[var(--brand-gold)] pl-4 font-display text-lg font-semibold text-[var(--brand-navy)]">
              &ldquo;We built Incepto Scholars because we knew exactly what you
              needed — because we needed it too.&rdquo;
            </blockquote>
          </div>

          <aside className="section-navy rounded-xl p-8">
            <p className="eyebrow">RESEARCH DOCTORATES</p>
            <h3 className="text-2xl font-bold text-[var(--on-dark)]">
              Founded on Lived Academic Rigour
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[var(--on-dark-muted)]">
              Mentorship grounded in doctoral journeys completed at top tier
              research universities.
            </p>
            <div className="mt-6 grid gap-4">
              <div className="navy-card">
                <p className="font-bold text-[var(--brand-gold)]">
                  Cranfield University · United Kingdom
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--on-dark-muted)]">
                  Europe&apos;s foremost postgraduate research specialist ·
                  World-ranked engineering &amp; management doctoral research
                </p>
              </div>
              <div className="navy-card">
                <p className="font-bold text-[var(--brand-gold)]">
                  MDI Gurgaon · India
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--on-dark-muted)]">
                  Fellow Programme in Management (FPM) · Premier national
                  management doctoral research
                </p>
              </div>
            </div>
            <p className="mt-6 text-xs font-bold tracking-wide text-[var(--brand-gold)]">
              1-on-1 Mentorship · Zero Generic Content
            </p>
          </aside>
        </div>
      </section>

      <section className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">THE PROBLEM</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              The PhD Application Market Is Broken.
            </h2>
            <p className="mt-2 text-base text-[var(--ink-secondary)]">
              Here&apos;s what most candidates are working with — and why it
              isn&apos;t enough.
            </p>
          </div>
          <div className="grid-3 mt-10">
            {problemCards.map((card) => (
              <article
                key={card.trap}
                className="surface-card flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs font-extrabold tracking-widest text-[var(--ink-muted)]">
                    {card.trap}
                  </p>
                  <p className="mt-3 font-display text-lg font-bold text-[var(--brand-navy)]">
                    {card.quote}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {card.reality}
                  </p>
                </div>
                <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
                  <p className="text-xs font-extrabold tracking-widest text-[var(--brand-teal)]">
                    THE INCEPTO ANSWER
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--brand-navy)]">
                    {card.answer}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-white section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">HOW WE THINK</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              Four Beliefs That Shape Everything We Do.
            </h2>
          </div>
          <div className="grid-2 mt-10">
            {beliefs.map((belief) => (
              <article key={belief.num} className="warm-card">
                <span className="text-xs font-extrabold tracking-widest text-[var(--brand-teal)]">
                  {belief.num}
                </span>
                <h3 className="mt-2 text-xl font-bold text-[var(--brand-navy)]">
                  {belief.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {belief.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">YOUR MENTORS</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              Guided by Scholars Who Have Been Exactly Where You Are.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
              Incepto Scholars is led by two doctoral academics who hold PhDs
              from world-ranked research universities.
            </p>
          </div>
          <div className="grid-2 mt-10">
            <article className="surface-card">
              <p className="text-xs font-extrabold tracking-widest text-[var(--brand-teal)]">
                SENIOR DOCTORAL SCHOLAR · CRANFIELD UNIVERSITY
              </p>
              <h3 className="mt-2 text-xl font-bold text-[var(--brand-navy)]">
                Lead Mentor — PhD Research &amp; Application Strategy
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Specialises in research design, proposal development, and
                application strategy for competitive PhD programmes across
                India, the UK, and the United States.
              </p>
              <p className="mt-5 text-xs font-extrabold tracking-wider text-[var(--ink-muted)]">
                AREAS OF EXPERTISE
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  "Research design",
                  "Proposal writing",
                  "Supervisor matching",
                  "Personal statement strategy",
                  "UK / US / Australia apps",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--brand-surface)] px-3 py-1 text-xs font-semibold text-[var(--brand-navy)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>

            <article className="surface-card">
              <p className="text-xs font-extrabold tracking-widest text-[var(--brand-teal)]">
                SENIOR DOCTORAL SCHOLAR · MDI GURGAON (FPM)
              </p>
              <h3 className="mt-2 text-xl font-bold text-[var(--brand-navy)]">
                Lead Mentor — DBA &amp; Management Research
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Brings deep expertise in business research, management theory,
                and the executive doctoral journey across premier institutions
                including IIM Ahmedabad and ISB.
              </p>
              <p className="mt-5 text-xs font-extrabold tracking-wider text-[var(--ink-muted)]">
                AREAS OF EXPERTISE
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  "DBA research design",
                  "Management & OB research",
                  "Literature review",
                  "Dissertation framing",
                  "Executive doctoral journey",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--brand-surface)] px-3 py-1 text-xs font-semibold text-[var(--brand-navy)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section-white section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">INCEPTO BY THE NUMBERS</p>
            <blockquote className="m-0 font-display text-xl font-semibold leading-relaxed text-[var(--brand-navy)]">
              &ldquo;Incepto Scholars is a boutique doctoral mentoring practice
              — small by design, because personal mentorship only works at scale
              when quality is protected.&rdquo;
            </blockquote>
          </div>
          <div className="grid-3 mt-10 text-center">
            <article className="warm-card">
              <p className="font-display text-4xl font-bold text-[var(--brand-navy)]">
                7 Phases
              </p>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Structured PhD Framework GPS
              </p>
            </article>
            <article className="warm-card">
              <p className="font-display text-4xl font-bold text-[var(--brand-navy)]">
                2 Institutions
              </p>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Cranfield &amp; MDI FPM Doctorates
              </p>
            </article>
            <article className="warm-card">
              <p className="font-display text-4xl font-bold text-[var(--brand-navy)]">
                1:1 Mentorship
              </p>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Dedicated Personalized Sessions
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="section-surface section-pad">
        <div className="page-wrap flex justify-center">
          <div className="surface-card max-w-3xl text-center">
            <p className="eyebrow">ABOUT INCEPTO SCHOLARS</p>
            <h2 className="text-2xl font-bold text-[var(--brand-navy)] sm:text-3xl">
              A Registered Consulting Practice. Built for the Long Term.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Incepto Scholars is a division of Prismpoint Consulting Private
              Limited, a management consultancy registered in India. We operate
              with the discipline, ethics, and accountability of a professional
              services firm.
            </p>
            <p className="mt-5 border-t border-[var(--border-subtle)] pt-4 text-xs font-semibold text-[var(--ink-muted)]">
              Prismpoint Consulting Private Limited · CIN U70200UP2025PTC226754
              · Registered in India
            </p>
          </div>
        </div>
      </section>

      <section className="section-navy section-pad border-t-2 border-[var(--brand-gold)]">
        <div className="page-wrap">
          <div className="section-header-center">
            <div className="gold-rule" />
            <h2 className="text-3xl font-bold text-[var(--on-dark)] sm:text-4xl">
              Ready to Start Your Doctoral Journey?
            </h2>
            <p className="mt-3 text-base text-[var(--on-dark-muted)]">
              Explore our programmes, or book a free discovery call to speak
              with one of our mentors.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link className="button button-gold" href="/how-it-works">
                Check My PhD Readiness →
              </Link>
              <Link
                className="button button-outline-light"
                href="/programmes/compare"
              >
                Explore Programmes
              </Link>
            </div>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
