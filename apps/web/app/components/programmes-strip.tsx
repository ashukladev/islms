"use client";

import Link from "next/link";
import { useState } from "react";

const phdProgrammes = [
  {
    name: "INCEPTO RISE",
    tagline: "Start with Clarity.",
    sessions: "13 sessions · 3–5 months",
    price: "₹75,000",
    merit: "Merit Award: ₹10,000 off",
    desc: "For candidates at the very beginning — exploring whether a PhD is right for them and building their first research idea.",
    href: "/programmes/compare",
    popular: false,
  },
  {
    name: "INCEPTO CLIMB",
    tagline: "Build the Foundations.",
    sessions: "18 sessions · 5–7 months",
    price: "₹1,10,000",
    merit: "Merit Award: ₹15,000 off",
    desc: "For candidates who have a research interest and need structured support to develop a proposal and identify the right supervisors.",
    href: "/programmes/is-climb",
    popular: true,
  },
  {
    name: "INCEPTO CREST",
    tagline: "Go the Full Distance.",
    sessions: "24 sessions · 8–10 months",
    price: "₹1,55,000",
    merit: "Merit Award: ₹20,000 off",
    desc: "For candidates wanting comprehensive support across the full journey — research design, proposal, personal statement & supervisor outreach.",
    href: "/programmes/compare",
    popular: false,
  },
  {
    name: "INCEPTO SOAR",
    tagline: "Entire Doctoral Life, Supported.",
    sessions: "50 sessions · 24 months",
    price: "₹2,75,000",
    merit: "Merit Award: ₹25,000 off",
    desc: "For doctoral students already enrolled who want a dedicated mentor throughout their entire PhD — from Year 1 through viva and beyond.",
    href: "/programmes/compare",
    popular: false,
  },
];

const dbaProgrammes = [
  {
    name: "DBA FOCUS",
    badgeClass: "badge-dba-focus",
    tagline: "Executive Research Framing.",
    sessions: "10 sessions · 3–5 months",
    price: "₹1,70,000",
    merit: "Merit Award applied",
    desc: "For senior professionals framing workplace problems, executive research feasibility, and DBA admissions essays.",
    href: "/programmes/compare",
  },
  {
    name: "DBA COMPREHENSIVE",
    badgeClass: "badge-dba-comp",
    tagline: "Full Executive Doctoral Support.",
    sessions: "18 sessions · 6–9 months",
    price: "₹2,50,000",
    merit: "Merit Award applied",
    desc: "Comprehensive 1-on-1 mentorship across blocks B1–B6, Golden Thread ethics & audit, and mock viva defense.",
    href: "/programmes/compare",
  },
];

export function ProgrammesStrip() {
  const [track, setTrack] = useState<"phd" | "dba">("phd");

  return (
    <section id="programmes" className="section-pad">
      <div className="page-wrap">
        <div className="section-header-center">
          <p className="eyebrow">OUR PROGRAMMES</p>
          <h2 className="text-3xl font-bold tracking-tight text-[var(--brand-navy)] sm:text-4xl">
            Find the Programme That Fits Your Stage.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
            From your first research idea to your acceptance letter — we have a
            programme for every stage of the PhD and DBA journey.
          </p>
        </div>

        <div className="mt-8 flex justify-center">
          <div
            className="inline-flex rounded-md bg-[var(--brand-surface)] p-1"
            role="tablist"
            aria-label="Programme tracks"
          >
            <button
              type="button"
              role="tab"
              aria-selected={track === "phd"}
              onClick={() => setTrack("phd")}
              className={`cursor-pointer rounded-md px-5 py-2.5 text-sm font-bold transition-colors ${
                track === "phd"
                  ? "bg-[var(--brand-navy)] text-[var(--on-dark)]"
                  : "text-[var(--ink-secondary)]"
              }`}
            >
              PhD Programmes
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={track === "dba"}
              onClick={() => setTrack("dba")}
              className={`cursor-pointer rounded-md px-5 py-2.5 text-sm font-bold transition-colors ${
                track === "dba"
                  ? "bg-[var(--brand-navy)] text-[var(--on-dark)]"
                  : "text-[var(--ink-secondary)]"
              }`}
            >
              DBA Programmes
            </button>
          </div>
        </div>

        {track === "phd" ? (
          <div className="grid-4 mt-8">
            {phdProgrammes.map((prog) => (
              <article
                key={prog.name}
                className={`surface-card flex flex-col justify-between ${
                  prog.popular ? "border-2 border-[var(--brand-gold)]" : ""
                }`}
              >
                <div>
                  {prog.popular ? (
                    <span className="mb-3 inline-block rounded-full bg-[var(--brand-gold)] px-3 py-1 text-xs font-extrabold tracking-wide text-[var(--brand-navy)]">
                      ★ MOST POPULAR
                    </span>
                  ) : null}
                  <p className="text-xs font-extrabold tracking-widest text-[var(--brand-teal)]">
                    {prog.name}
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-[var(--brand-navy)]">
                    {prog.tagline}
                  </h3>
                  <p className="mt-3 text-xs font-semibold text-[var(--ink-muted)]">
                    {prog.sessions}
                  </p>
                  <p className="mt-2 font-display text-2xl font-bold text-[var(--brand-navy)]">
                    {prog.price}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[var(--brand-teal)]">
                    {prog.merit}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {prog.desc}
                  </p>
                </div>
                <Link
                  href={prog.href}
                  className="mt-6 inline-flex items-center text-sm font-bold text-[var(--brand-navy)] underline decoration-[var(--brand-gold)] decoration-2 underline-offset-4"
                >
                  Learn More →
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="grid-2 mt-8">
            {dbaProgrammes.map((prog) => (
              <article
                key={prog.name}
                className="surface-card flex flex-col justify-between"
              >
                <div>
                  <span
                    className={`${prog.badgeClass} mb-3 inline-block rounded-full px-3 py-1 text-xs font-extrabold tracking-wide`}
                  >
                    {prog.name}
                  </span>
                  <h3 className="text-xl font-bold text-[var(--brand-navy)]">
                    {prog.tagline}
                  </h3>
                  <p className="mt-2 text-xs font-semibold text-[var(--ink-muted)]">
                    {prog.sessions}
                  </p>
                  <p className="mt-2 font-display text-2xl font-bold text-[var(--brand-navy)]">
                    {prog.price}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[var(--brand-teal)]">
                    {prog.merit}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {prog.desc}
                  </p>
                </div>
                <Link
                  href={prog.href}
                  className="mt-6 inline-flex items-center text-sm font-bold text-[var(--brand-navy)] underline decoration-[var(--brand-gold)] decoration-2 underline-offset-4"
                >
                  Compare Programmes →
                </Link>
              </article>
            ))}
          </div>
        )}

        <p className="mt-8 text-center text-sm font-medium text-[var(--ink-secondary)]">
          Looking for Enhancement Modules or à la carte sessions?{" "}
          <Link
            href="/programmes/is-climb#enhancements"
            className="font-bold text-[var(--brand-teal)] underline underline-offset-4"
          >
            See all options →
          </Link>
        </p>
      </div>
    </section>
  );
}
