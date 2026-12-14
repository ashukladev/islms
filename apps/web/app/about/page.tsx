import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "../components/marketing-shell";
import { PenIcon, type PenIconName } from "../components/pen-icon";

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

const beliefs: Array<{
  num: string;
  icon: PenIconName;
  title: string;
  body: string;
}> = [
  {
    num: "01",
    icon: "explore",
    title: "Structure is a form of care.",
    body: "A doctoral journey without a clear framework isn't freeing — it's frightening. Incepto's structured programme isn't bureaucratic. It's a gift. When you know exactly where you are and what comes next, you can focus all your energy on doing the work.",
  },
  {
    num: "02",
    icon: "person",
    title: "Mentorship only works when it's personal.",
    body: "The moment a mentor is assigned to fifty students, they stop being a mentor. They become a broadcaster. At Incepto, every mentor relationship is one-to-one, sustained, and specific. Your mentor knows your work, your gaps, and your goals — because they have to.",
  },
  {
    num: "03",
    icon: "workspace_premium",
    title: "The right candidate deserves the right outcome.",
    body: "We are not in the business of getting anyone into a PhD. We are in the business of getting the right people into the right programmes. Our admissions process exists because we only take students we believe we can genuinely help — and we hold ourselves accountable for the outcome.",
  },
  {
    num: "04",
    icon: "verified_user",
    title: "Excellence is the only standard.",
    body: "From the universities our students target to the quality of the feedback they receive, Incepto operates at one level: world-class. We are not the cheapest option. We are the option that works.",
  },
];

export default function AboutPage() {
  return (
    <MarketingShell>
      {/* Hero */}
      <section className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">ABOUT INCEPTO SCHOLARS</p>
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-[var(--brand-navy)] sm:text-5xl">
              We Exist Because Someone Should Have Done This Sooner.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--ink-secondary)]">
              Incepto Scholars was built by doctoral scholars who went through
              exactly what you&apos;re facing — and who know how much difference
              the right guidance makes.
            </p>
            <div className="gold-rule" />
          </div>
        </div>
      </section>

      {/* Origin Story */}
      <section className="section-white section-pad border-y border-[var(--brand-surface)]">
        <div className="page-wrap grid items-start gap-12 lg:grid-cols-[1fr_440px]">
          <div className="grid gap-5">
            <p className="eyebrow m-0">OUR STORY</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              Built from the Inside Out.
            </h2>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              Incepto Scholars was founded by two doctoral scholars who between
              them hold PhDs and doctorates from some of the world&apos;s most
              respected research universities — Cranfield University and MDI
              Gurgaon. They didn&apos;t study at these institutions. They earned
              their doctorates there. They know what a PhD actually requires,
              not what a YouTube video says it does.
            </p>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              After years of mentoring students informally — fielding questions
              after seminars, helping colleagues&apos; daughters navigate UCAS,
              guiding MBA peers through research proposals at midnight — they
              realised the same pattern was repeating. Brilliant, capable
              candidates were failing their applications not for lack of
              intelligence, but for lack of structure. Nobody was giving them
              the GPS. Just a pile of brochures and a WhatsApp group.
            </p>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              So they built what they wished had existed when they were
              applying. A structured, mentor-led programme designed around the
              actual doctoral admissions process — not a course, not a chatbot,
              not a wishlist of resources. A dedicated mentor. A clear roadmap.
              A framework that turns a daunting journey into a navigable one.
            </p>
            <blockquote className="m-0 rounded border-l-4 border-[var(--brand-gold)] bg-[var(--brand-background)] px-7 py-5 font-display text-xl leading-relaxed text-[var(--brand-teal)]">
              &ldquo;We built Incepto Scholars because we knew exactly what you
              needed — because we needed it too.&rdquo;
            </blockquote>
          </div>

          <aside className="section-navy rounded-lg border border-[var(--brand-gold)] p-9">
            <p className="eyebrow">RESEARCH DOCTORATES</p>
            <h3 className="text-2xl font-bold text-[var(--on-dark)]">
              Founded on Lived Academic Rigour
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--on-dark-muted)]">
              Mentorship grounded in doctoral journeys completed at top tier
              research universities.
            </p>
            <div className="mt-6 grid gap-4">
              <div className="navy-card rounded-md p-4">
                <p className="m-0 text-sm font-semibold text-[var(--on-dark)]">
                  Cranfield University · United Kingdom
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--on-dark-muted)]">
                  Europe&apos;s foremost postgraduate research specialist ·
                  World-ranked engineering &amp; management doctoral research
                </p>
              </div>
              <div className="navy-card rounded-md p-4">
                <p className="m-0 text-sm font-semibold text-[var(--on-dark)]">
                  MDI Gurgaon · India
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--on-dark-muted)]">
                  Fellow Programme in Management (FPM) · Premier national
                  management doctoral research
                </p>
              </div>
            </div>
            <div className="mt-6 rounded bg-[var(--brand-teal)] px-4 py-3 text-center text-xs font-semibold tracking-wide text-[var(--on-dark)]">
              1-on-1 Mentorship · Zero Generic Content
            </div>
          </aside>
        </div>
      </section>

      {/* The Problem */}
      <section className="section-pad border-b border-[var(--brand-surface)]">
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
          <div className="grid-3 mt-12">
            {problemCards.map((card) => (
              <article
                key={card.trap}
                className="flex flex-col overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--card-white)]"
              >
                <div className="problem-trap-block flex-1">
                  <p className="m-0 text-[11px] font-bold tracking-wider text-[var(--dba-comp)]">
                    {card.trap}
                  </p>
                  <p className="mt-3 font-display text-base font-semibold text-[var(--brand-navy)]">
                    {card.quote}
                  </p>
                  <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {card.reality}
                  </p>
                </div>
                <div className="problem-answer-block flex-1 border-t border-[var(--border-subtle)]">
                  <p className="m-0 text-[11px] font-bold tracking-wider text-[var(--brand-teal)]">
                    THE INCEPTO ANSWER
                  </p>
                  <p className="mt-2.5 text-sm font-medium leading-relaxed text-[var(--brand-navy)]">
                    {card.answer}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Philosophy Section */}
      <section className="section-white section-pad border-b border-[var(--brand-surface)]">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">HOW WE THINK</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              Four Beliefs That Shape Everything We Do.
            </h2>
          </div>
          <div className="grid-2 mt-12">
            {beliefs.map((belief) => (
              <article
                key={belief.num}
                className="warm-card flex flex-col gap-4 rounded-lg p-8"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded bg-[var(--brand-navy)] px-2.5 py-1 text-xs font-bold text-[var(--brand-gold)]">
                    {belief.num}
                  </span>
                  <span className="text-[var(--brand-teal)]">
                    <PenIcon name={belief.icon} className="h-5 w-5" />
                  </span>
                </div>
                <div className="h-0.5 w-10 bg-[var(--brand-gold)]" />
                <h3 className="m-0 text-xl font-bold text-[var(--brand-navy)]">
                  {belief.title}
                </h3>
                <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {belief.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Mentors Section */}
      <section className="section-pad border-b border-[var(--brand-surface)]">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">YOUR MENTORS</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              Guided by Scholars Who Have Been Exactly Where You Are.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
              Incepto Scholars is led by two doctoral academics who hold PhDs
              from world-ranked research universities. Between them, they bring
              decades of experience in research, teaching, and doctoral
              supervision.
            </p>
          </div>
          <div className="grid-2 mt-12">
            <article className="surface-card flex flex-col gap-6 rounded-lg p-8">
              <div className="h-[3px] w-full bg-[var(--brand-gold)]" />
              <div className="flex items-center gap-5">
                <span className="mentor-avatar-circle">
                  <PenIcon name="school" className="h-8 w-8" />
                </span>
                <div>
                  <p className="m-0 text-[11px] font-bold tracking-wider text-[var(--brand-teal)]">
                    SENIOR DOCTORAL SCHOLAR · CRANFIELD UNIVERSITY
                  </p>
                  <h3 className="mt-1.5 text-lg font-bold text-[var(--brand-navy)]">
                    Lead Mentor — PhD Research &amp; Application Strategy
                  </h3>
                </div>
              </div>
              <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
                A researcher with a doctorate from Cranfield University — one of
                Europe&apos;s leading research-intensive institutions — our Lead
                Mentor specialises in research design, proposal development, and
                application strategy for competitive PhD programmes. With over a
                decade of experience in international higher education across
                India, the UK, and the United States, they bring both academic
                rigour and practical insight to every student relationship.
              </p>
              <div>
                <p className="m-0 text-[11px] font-bold tracking-wider text-[var(--ink-muted)]">
                  AREAS OF EXPERTISE
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    "Research design",
                    "Proposal writing",
                    "Supervisor matching",
                    "Personal statement strategy",
                    "UK / US / Australia apps",
                  ].map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-[var(--brand-teal)] bg-[var(--teal-soft)] px-2.5 py-1 text-xs font-medium text-[var(--brand-teal)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </article>

            <article className="surface-card flex flex-col gap-6 rounded-lg p-8">
              <div className="h-[3px] w-full bg-[var(--brand-gold)]" />
              <div className="flex items-center gap-5">
                <span className="mentor-avatar-circle">
                  <PenIcon name="school" className="h-8 w-8" />
                </span>
                <div>
                  <p className="m-0 text-[11px] font-bold tracking-wider text-[var(--brand-teal)]">
                    SENIOR DOCTORAL SCHOLAR · MDI GURGAON (FPM)
                  </p>
                  <h3 className="mt-1.5 text-lg font-bold text-[var(--brand-navy)]">
                    Lead Mentor — DBA &amp; Management Research
                  </h3>
                </div>
              </div>
              <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
                A Fellow Programme in Management (FPM) graduate from MDI Gurgaon
                — one of India&apos;s premier management institutions — our DBA
                and research methodology specialist brings deep expertise in
                business research, management theory, and the executive doctoral
                journey. With experience spanning IIM Ahmedabad, ISB, and
                international academic roles, they understand the unique
                challenges facing senior professionals pursuing doctoral-level
                qualifications alongside executive careers.
              </p>
              <div>
                <p className="m-0 text-[11px] font-bold tracking-wider text-[var(--ink-muted)]">
                  AREAS OF EXPERTISE
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    "DBA research design",
                    "Management & OB research",
                    "Literature review",
                    "Dissertation framing",
                    "Executive doctoral journey",
                  ].map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-[var(--brand-teal)] bg-[var(--teal-soft)] px-2.5 py-1 text-xs font-medium text-[var(--brand-teal)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Trust & Numbers */}
      <section className="section-white section-pad border-y border-[var(--brand-surface)]">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">INCEPTO BY THE NUMBERS</p>
            <blockquote className="m-0 font-display text-xl font-normal leading-relaxed text-[var(--brand-navy)] sm:text-2xl">
              &ldquo;Incepto Scholars is a boutique doctoral mentoring practice
              — small by design, because personal mentorship only works at scale
              when quality is protected. We take the candidates we know we can
              help. No cohorts. No volume. Just serious students and the mentors
              who guide them.&rdquo;
            </blockquote>
          </div>
          <div className="mx-auto mt-10 grid max-w-4xl gap-8 sm:grid-cols-3">
            <article className="warm-card flex flex-col items-center rounded-lg px-5 py-6 text-center">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-bold text-[var(--brand-navy)]">
                  7
                </span>
                <span className="text-sm font-semibold text-[var(--brand-gold)]">
                  Phases
                </span>
              </div>
              <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                Structured PhD Framework GPS
              </p>
            </article>
            <article className="warm-card flex flex-col items-center rounded-lg px-5 py-6 text-center">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-bold text-[var(--brand-navy)]">
                  2
                </span>
                <span className="text-sm font-semibold text-[var(--brand-gold)]">
                  Institutions
                </span>
              </div>
              <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                Cranfield &amp; MDI FPM Doctorates
              </p>
            </article>
            <article className="warm-card flex flex-col items-center rounded-lg px-5 py-6 text-center">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-bold text-[var(--brand-navy)]">
                  1:1
                </span>
                <span className="text-sm font-semibold text-[var(--brand-gold)]">
                  Mentorship
                </span>
              </div>
              <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                Dedicated Personalized Sessions
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Registered Entity */}
      <section className="section-surface section-pad">
        <div className="page-wrap flex justify-center">
          <div className="surface-card flex max-w-3xl flex-col items-center rounded-lg px-8 py-12 text-center sm:px-14">
            <span className="entity-shield-circle">
              <PenIcon name="verified_user" className="h-6 w-6" />
            </span>
            <p className="mt-5 text-xs font-bold tracking-widest text-[var(--ink-muted)]">
              ABOUT INCEPTO SCHOLARS
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[var(--brand-navy)] sm:text-3xl">
              A Registered Consulting Practice. Built for the Long Term.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Incepto Scholars is a division of Prismpoint Consulting Private
              Limited, a management consultancy registered in India. We operate
              with the discipline, ethics, and accountability of a professional
              services firm — because our students are making some of the most
              significant academic and financial decisions of their lives, and
              they deserve a practice that takes that seriously.
            </p>
            <div className="my-5 h-px w-48 bg-[var(--border-subtle)]" />
            <p className="m-0 text-xs font-medium text-[var(--ink-muted)]">
              Prismpoint Consulting Private Limited · CIN U70200UP2025PTC226754
              · Registered in India
            </p>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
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
