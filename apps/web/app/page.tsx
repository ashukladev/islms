import Link from "next/link";
import { LeadQuestionnaireCarousel } from "./components/lead-questionnaire-carousel";
import { MarketingShell } from "./components/marketing-shell";
import { PenIcon, type PenIconName } from "./components/pen-icon";
import { ProgrammesStrip } from "./components/programmes-strip";

const trustBadges: Array<{ icon: PenIconName; label: string }> = [
  { icon: "school", label: "Mentors with PhDs from Cranfield & MDI" },
  { icon: "route", label: "Structured 7-Phase PhD Journey Framework" },
  {
    icon: "public",
    label: "Candidates placed at UK, Australian & Indian universities",
  },
  { icon: "person", label: "1-on-1 Live Mentoring — Not Recorded Courses" },
  {
    icon: "verified_user",
    label: "Prismpoint Consulting Pvt. Ltd. · CIN U70200UP2025PTC226754",
  },
];

const approachCards: Array<{
  icon: PenIconName;
  title: string;
  body: string;
}> = [
  {
    icon: "explore",
    title: "Structured, Not Generic",
    body: "Our 7-phase PhD Journey Framework gives you a GPS-style roadmap — from choosing your research topic to submitting your application. No confusion. No guesswork.",
  },
  {
    icon: "school",
    title: "Mentor-Led, Not Automated",
    body: "Every session is live, 1-on-1, and led by a mentor with a real doctoral degree from a world-ranked university. Your progress is personal — not algorithmically managed.",
  },
  {
    icon: "calendar_today",
    title: "Built for the Long Game",
    body: "Whether you're starting from zero or already mid-application, we meet you where you are. Our programmes run from 4 months to 2 years — designed around your life, not a fixed cohort calendar.",
  },
];

const processSteps = [
  {
    num: "1",
    title: "Apply & Be Assessed",
    body: "You complete a short application. We review your profile and research interests to confirm you're a strong fit for the programme.",
  },
  {
    num: "2",
    title: "Meet Your Mentor",
    body: "We match you with the mentor best suited to your research area. Your first session is a deep-dive orientation — no templates, no scripts.",
  },
  {
    num: "3",
    title: "Follow the Framework",
    body: "We work through Incepto's 7-phase PhD Journey Framework together — one phase at a time, at a pace that works for your schedule.",
  },
  {
    num: "4",
    title: "Build Your Application",
    body: "Research proposal, personal statement, supervisor outreach, university shortlist — all crafted with your mentor, not by them.",
  },
  {
    num: "5",
    title: "Submit & Succeed",
    body: "You submit with confidence. We celebrate your offer — and stay with you through enrolment if you're on the Soar programme.",
  },
];

const inclusionsLeft: Array<{
  icon: PenIconName;
  title: string;
  body: string;
}> = [
  {
    icon: "school",
    title: "A mentor who has been exactly where you are",
    body: "Live 1-on-1 sessions with a doctoral scholar from a world-ranked university — not a chatbot, not a recorded course.",
  },
  {
    icon: "edit_note",
    title: "Feedback that actually moves your work forward",
    body: "Written comments on your chapters and proposals — specific, actionable, never vague.",
  },
  {
    icon: "bolt",
    title: "Tools to keep momentum between sessions",
    body: "A student dashboard built for the way doctoral scholars actually work — focus, accountability, and progress visibility in one place.",
  },
  {
    icon: "workspace_premium",
    title: "An enrichment layer that keeps you growing",
    body: "Masterclasses, expert sessions, and a scholar community — available as an annual add-on for those who want more.",
  },
];

const inclusionsRight: Array<{
  icon: PenIconName;
  title: string;
  body: string;
}> = [
  {
    icon: "explore",
    title: "A clear path, not a pile of materials",
    body: "A personalised milestone plan so you always know what to do next — and why.",
  },
  {
    icon: "menu_book",
    title: "A curated resource library, not a content dump",
    body: "Handpicked guides, templates, and references selected for your research — gated for enrolled students only.",
  },
  {
    icon: "chat",
    title: "You're never stuck alone between calls",
    body: "Direct mentor access for quick unblocks — because doctoral crises don't wait for your next session.",
  },
];

const testimonials = [
  {
    quote:
      "“I had been applying to PhD programmes for two years with no success. My Incepto mentor helped me understand what supervisors actually look for — and I received three offers within six months.”",
    author: "— [Name withheld]",
    offer: "PhD offer: University of Edinburgh",
  },
  {
    quote:
      "“The structure is what sets Incepto apart. I always knew exactly where I was in the process and what I needed to do next. It removed the anxiety completely.”",
    author: "— [Name withheld]",
    offer: "DBA offer: Henley Business School",
  },
  {
    quote:
      "“My mentor didn't write my proposal for me — she helped me discover what I actually wanted to research. That's a completely different thing.”",
    author: "— [Name withheld]",
    offer: "PhD offer: University of Melbourne",
  },
];

export default function Home() {
  const turnstileEnabled = process.env.TURNSTILE_ENABLED === "1";
  const turnstileSiteKey = process.env.TURNSTILE_SITE_KEY || undefined;
  const googleClientId = process.env.GOOGLE_CLIENT_ID || undefined;

  return (
    <MarketingShell>
      <section
        className="hero-split-section"
        aria-label="Doctorate mentoring tracks"
      >
        <div className="page-wrap">
          <h1 className="sr-only">
            Incepto Scholars — Executive DBA and PhD Mentoring
          </h1>
          <div className="hero-split-grid">
            <Link
              href="/programmes/compare?track=dba"
              className="hero-track-card hero-track-card--dba"
            >
              <div className="hero-track-card__inner">
                <div>
                  <p className="hero-track-card__eyebrow">
                    EXECUTIVE DOCTORATE
                  </p>
                  <h2 className="hero-track-card__title">
                    Doctor of Business Administration (DBA)
                  </h2>
                  <p className="hero-track-card__summary">
                    Structured 1-on-1 executive mentorship for senior leaders
                    turning workplace challenges into rigorous Doctorate
                    research.
                  </p>
                  <ul className="hero-track-card__details">
                    <li>DBA Focus · 10 sessions · 3–5 months</li>
                    <li>DBA Comprehensive · 18 sessions · 6–9 months</li>
                    <li>Blocks B1–B6 · Golden Thread Ethics · Mock Viva</li>
                  </ul>
                </div>
                <span className="hero-track-card__cta">
                  Explore DBA Programmes →
                </span>
              </div>
            </Link>

            <Link
              href="/programmes/compare?track=phd"
              className="hero-track-card hero-track-card--phd"
            >
              <div className="hero-track-card__inner">
                <div>
                  <p className="hero-track-card__eyebrow">RESEARCH DOCTORATE</p>
                  <h2 className="hero-track-card__title">
                    Doctor of Philosophy (PhD)
                  </h2>
                  <p className="hero-track-card__summary">
                    Live 1-on-1 mentoring across our 7-phase PhD Journey
                    Framework — from research question and proposal to viva.
                  </p>
                  <ul className="hero-track-card__details">
                    <li>
                      IS Rise &amp; IS Climb · 13–18 sessions · 3–7 months
                    </li>
                    <li>
                      IS Crest &amp; IS Soar · 24–50 sessions · 8–24 months
                    </li>
                    <li>
                      Research Design · Supervisor Outreach · Full Thesis
                      Support
                    </li>
                  </ul>
                </div>
                <span className="hero-track-card__cta">
                  Explore PhD Programmes →
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--border-subtle)] bg-[var(--brand-background)] py-5">
        <div className="page-wrap grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {trustBadges.map((badge) => (
            <div
              key={badge.label}
              className="flex items-start gap-2.5 text-xs font-semibold leading-snug text-[var(--ink-secondary)]"
            >
              <span className="mt-0.5 flex-none text-[var(--brand-gold)]">
                <PenIcon name={badge.icon} className="h-4 w-4" />
              </span>
              <span>{badge.label}</span>
            </div>
          ))}
        </div>
      </section>

      <LeadQuestionnaireCarousel
        turnstileEnabled={turnstileEnabled}
        turnstileSiteKey={turnstileSiteKey}
        googleClientId={googleClientId}
      />

      <section className="section-white section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">OUR APPROACH</p>
            <h2 className="text-3xl font-bold tracking-tight text-[var(--brand-navy)] sm:text-4xl">
              Not a Course. Not a Coach. A Mentor Who&apos;s Done It.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
              Most PhD preparation programmes hand you videos, templates, and a
              WhatsApp group. Incepto Scholars gives you something different: a
              dedicated mentor with their own doctoral degree, a structured
              framework for every phase of your journey, and 1-on-1 live
              sessions built around your research — not a generic syllabus.
            </p>
          </div>
          <div className="grid-3 mt-12">
            {approachCards.map((card) => (
              <article key={card.title} className="warm-card card-top-gold">
                <span className="approach-icon">
                  <PenIcon name={card.icon} className="h-5 w-5" />
                </span>
                <h3 className="text-xl font-bold text-[var(--brand-navy)]">
                  {card.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {card.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <ProgrammesStrip />

      <section className="section-white section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">YOUR MENTORS</p>
            <h2 className="text-3xl font-bold tracking-tight text-[var(--brand-navy)] sm:text-4xl">
              Guided by Scholars Who&apos;ve Done It.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
              Every Incepto student is mentored by a doctoral scholar with a PhD
              from a world-ranked research university — not a consultant, not a
              coach, not a course creator.
            </p>
          </div>

          <div className="grid-2 mt-12">
            <article className="warm-card card-top-navy">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-2xl font-bold text-[var(--brand-navy)]">
                  Senior Doctoral Scholar
                </h3>
                <span className="rounded-full bg-[var(--brand-surface)] px-3 py-1 text-xs font-extrabold tracking-wider text-[var(--brand-navy)]">
                  ANONYMISED STAGING
                </span>
              </div>
              <ul className="mt-4 grid list-none gap-2 pl-0 text-sm font-semibold text-[var(--brand-teal)]">
                <li>✦ PhD — Cranfield University, UK</li>
                <li>
                  ✦ Specialisation: Leadership &amp; Organisational Change
                </li>
                <li>
                  ✦ 12+ years international teaching experience — India, UK,
                  United States
                </li>
                <li>✦ Former faculty: UK higher education institutions</li>
              </ul>
              <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                A scholar whose doctoral research sits at the intersection of
                leadership, organisational behaviour, and institutional
                governance. With over a decade of teaching and research
                experience across three continents, she brings a rare
                combination of academic rigour and real-world insight to every
                mentoring relationship.
              </p>
            </article>

            <article className="warm-card card-top-navy">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-2xl font-bold text-[var(--brand-navy)]">
                  Senior Doctoral Scholar
                </h3>
                <span className="rounded-full bg-[var(--brand-surface)] px-3 py-1 text-xs font-extrabold tracking-wider text-[var(--brand-navy)]">
                  ANONYMISED STAGING
                </span>
              </div>
              <ul className="mt-4 grid list-none gap-2 pl-0 text-sm font-semibold text-[var(--brand-teal)]">
                <li>✦ FPM (Fellow Programme in Management) — MDI Gurgaon</li>
                <li>
                  ✦ Specialisation: Management &amp; Organisational Studies
                </li>
                <li>✦ Academic experience: IIM Ahmedabad, ISB</li>
                <li>✦ Associate Professor — Management discipline</li>
              </ul>
              <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                A management scholar with a Fellow Programme degree from one of
                India&apos;s most respected business schools and experience
                across premier institutions including IIM Ahmedabad and ISB. He
                brings deep knowledge of doctoral research methodology and the
                Indian and global DBA landscape.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">THE PROCESS</p>
            <h2 className="text-3xl font-bold tracking-tight text-[var(--brand-navy)] sm:text-4xl">
              From Your First Enquiry to Your Acceptance Letter.
            </h2>
          </div>
          <div className="grid-5 mt-12">
            {processSteps.map((step, index) => (
              <article key={step.num} className="flex flex-col gap-4">
                <div className="process-step-head">
                  <span className="process-step-circle">{step.num}</span>
                  {index < processSteps.length - 1 ? (
                    <span className="process-step-line" aria-hidden="true" />
                  ) : null}
                </div>
                <h3 className="text-lg font-bold text-[var(--brand-navy)]">
                  {step.title}
                </h3>
                <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {step.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-white section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">EVERY PROGRAMME INCLUDES</p>
            <h2 className="text-3xl font-bold tracking-tight text-[var(--brand-navy)] sm:text-4xl">
              Everything You Need. Nothing You Don&apos;t.
            </h2>
          </div>
          <div className="grid-2 mt-12 items-start">
            <div className="grid gap-6">
              {inclusionsLeft.map((item) => (
                <article
                  key={item.title}
                  className="warm-card flex items-start gap-4"
                >
                  <span className="included-icon">
                    <PenIcon name={item.icon} className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-[var(--brand-navy)]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {item.body}
                    </p>
                  </div>
                </article>
              ))}
            </div>
            <div className="grid gap-6">
              {inclusionsRight.map((item) => (
                <article
                  key={item.title}
                  className="warm-card flex items-start gap-4"
                >
                  <span className="included-icon">
                    <PenIcon name={item.icon} className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-[var(--brand-navy)]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {item.body}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section-navy section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow">SCHOLAR EXPERIENCES</p>
            <h2 className="text-3xl font-bold tracking-tight text-[var(--on-dark)] sm:text-4xl">
              What Our Scholars Say.
            </h2>
          </div>
          <div className="grid-3 mt-12">
            {testimonials.map((item) => (
              <article
                key={item.offer}
                className="navy-card flex flex-col justify-between"
              >
                <div>
                  <p className="text-sm text-[var(--brand-gold)]">★★★★★</p>
                  <p className="mt-4 text-sm leading-relaxed text-[var(--on-dark)]">
                    {item.quote}
                  </p>
                </div>
                <div className="mt-6 border-t border-[var(--on-dark-muted)]/20 pt-4 text-xs">
                  <p className="font-bold text-[var(--on-dark)]">
                    {item.author}
                  </p>
                  <p className="mt-1 text-[var(--brand-gold)]">{item.offer}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-navy-deep section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <div className="gold-rule" />
            <h2 className="text-3xl font-bold tracking-tight text-[var(--on-dark)] sm:text-4xl">
              Ready to Begin Your Doctoral Journey?
            </h2>
            <p className="mt-3 text-base text-[var(--on-dark-muted)]">
              Applications are reviewed on a rolling basis. Cohort places are
              limited.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link className="button button-gold" href="/programmes/is-climb">
                Apply Now →
              </Link>
              <Link
                className="button button-outline-light"
                href="/programmes/compare"
              >
                Download the Programme Guide
              </Link>
            </div>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
