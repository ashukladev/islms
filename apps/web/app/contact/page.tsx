import type { Metadata } from "next";
import { MarketingShell } from "../components/marketing-shell";

export const metadata: Metadata = { title: "Contact Us" };

const faqs = [
  {
    q: "Can I speak directly to a doctoral mentor before making a commitment?",
    a: "Yes. We encourage all serious aspirants to complete our 4-minute PhD Readiness Assessment. If your background meets baseline doctoral requirements, you are invited to a complimentary 30-minute Discovery Call on Zoom with an academic mentor, where we review your Readiness Radar and research proposal concept live.",
  },
  {
    q: "How much do the programmes cost, and is financial assistance available?",
    a: "PhD programmes start from ₹75,000 + GST (after the Merit Award) for IS Rise and scale to IS Climb (₹1,10,000 + GST), IS Crest (₹1,55,000 + GST), and IS Soar (₹2,75,000 + GST). Merit Awards are applied automatically to every accepted scholar.",
  },
  {
    q: "What are your response times and operating hours?",
    a: "Our academic office operates Monday – Friday, 9:00 AM – 6:00 PM IST (GMT+5:30). We respond to emails within 1 business day.",
  },
  {
    q: "Do you write research proposals or papers for students?",
    badge: "ETHICS CHARTER",
    a: "Strictly no. Incepto Scholars operates under an uncompromised Academic Integrity Charter. We never write, ghostwrite, or falsify research proposals, literature reviews, or theses. We mentor you to conceive, design, draft, and defend your own scholarship to international university standards.",
  },
  {
    q: "Do you accept international and NRI applicants?",
    a: "Yes. We mentor doctoral candidates across India, the UK, Europe, the US, and Australia with 1-on-1 live online consultations.",
  },
];

export default function ContactPage() {
  return (
    <MarketingShell>
      {/* Hero */}
      <section className="section-pad">
        <div className="page-wrap">
          <div className="section-header-center">
            <p className="eyebrow-pill">GET IN TOUCH</p>
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-[var(--brand-navy)] sm:text-5xl">
              Speak Directly with an Academic Mentor.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-[var(--ink-secondary)]">
              Whether you have questions about PhD readiness, DBA eligibility,
              or our mentoring frameworks, we respond with scholarly rigor. No
              sales pressure. No automated bots.
            </p>
            <div className="gold-rule" />
          </div>
        </div>
      </section>

      {/* Direct Channels + Contact Policy */}
      <section className="pb-16">
        <div className="page-wrap grid-2 items-start">
          <div className="grid gap-5">
            <article className="surface-card">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-[var(--brand-navy)]">
                  Official Academic Inbox
                </h2>
                <span className="rounded-full bg-[var(--teal-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-teal)]">
                  1 business day SLA
                </span>
              </div>
              <p className="mt-3 text-base font-bold text-[var(--brand-teal)]">
                <a
                  href="mailto:hello@example.com?subject=Incepto%20Scholars%20Academic%20Enquiry"
                  className="underline underline-offset-4"
                >
                  hello@example.com
                </a>
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                For research proposals, academic CVs, institutional
                collaborations, and formal enquiries. Handled securely through
                our academic office inbox.
              </p>
              <div className="mt-5">
                <a
                  className="button button-gold"
                  href="mailto:hello@example.com?subject=Incepto%20Scholars%20Academic%20Enquiry"
                >
                  Email Academic Office →
                </a>
              </div>
            </article>

            <article className="surface-card">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-[var(--brand-navy)]">
                  Direct Advisory Channel
                </h2>
                <span className="rounded-full bg-[var(--brand-surface)] px-3 py-1 text-xs font-bold text-[var(--brand-navy)]">
                  Replies within 48h
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Prospective scholars seeking guidance on programme fit, cohort
                start dates, or eligibility can reach our academic coordinator
                directly by email with their preferred degree track (PhD or DBA)
                and current research stage.
              </p>
            </article>
          </div>

          <div className="grid gap-5">
            <article className="warm-card">
              <p className="text-xs font-extrabold tracking-widest text-[var(--brand-teal)]">
                CORPORATE ENTITY &amp; OPERATING HOURS
              </p>
              <p className="mt-3 text-sm font-semibold text-[var(--brand-navy)]">
                Incepto Scholars is an academic mentoring initiative of
                Prismpoint Consulting Private Limited.
              </p>
              <ul className="mt-4 grid gap-2 pl-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                <li>Corporate CIN: U70200UP2025PTC226754</li>
                <li>
                  Operating Hours: Monday – Friday, 9:00 AM – 6:00 PM IST
                  (GMT+5:30)
                </li>
                <li>
                  Academic Office: Noida / Gurugram Research Corridor, Uttar
                  Pradesh, India
                </li>
                <li>
                  Institutional Note: Non-commercial doctoral guidance; not
                  affiliated with, endorsed by, or an agent of any specific
                  university.
                </li>
              </ul>
            </article>

            <article className="rounded-xl border border-[var(--brand-gold)] bg-[var(--gold-soft)] p-6">
              <h2 className="text-lg font-bold text-[var(--brand-navy)]">
                Already an Enrolled Scholar?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">
                Reach your dedicated mentor directly or log in to your Scholar
                Workspace for session updates and approved academic resources.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section-white section-pad">
        <div className="page-wrap max-w-4xl">
          <div className="section-header-center">
            <p className="eyebrow-pill">BEFORE YOU WRITE TO US</p>
            <h2 className="text-3xl font-bold text-[var(--brand-navy)] sm:text-4xl">
              Frequently Answered Questions
            </h2>
            <p className="mt-2 text-base text-[var(--ink-secondary)]">
              Many common questions regarding eligibility, timelines, and costs
              are answered below.
            </p>
          </div>

          <div className="mt-10 grid gap-4">
            {faqs.map((faq) => (
              <article key={faq.q} className="warm-card">
                {faq.badge ? (
                  <span className="mb-2 inline-block rounded-full bg-[var(--brand-navy)] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[var(--brand-gold)]">
                    {faq.badge}
                  </span>
                ) : null}
                <h3 className="text-lg font-bold text-[var(--brand-navy)]">
                  {faq.q}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {faq.a}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
