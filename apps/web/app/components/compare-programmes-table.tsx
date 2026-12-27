"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Fragment, useEffect, useState } from "react";

const phdColumns = ["IS Rise", "IS Climb", "IS Crest", "IS Soar"] as const;
const dbaColumns = ["DBA Focus", "DBA Comprehensive"] as const;

const phdSections = [
  {
    section: "PRICE & TIME",
    rows: [
      {
        label: "Price after Merit Award + GST",
        values: ["₹75,000", "₹1,10,000", "₹1,55,000", "₹2,75,000"],
      },
      {
        label: "List price",
        values: ["₹85,000", "₹1,25,000", "₹1,75,000", "₹3,00,000"],
      },
      {
        label: "Merit Award",
        values: ["−₹10,000", "−₹15,000", "−₹20,000", "−₹25,000"],
      },
      { label: "Sessions", values: ["11", "15", "22", "~50"] },
      {
        label: "Duration",
        values: ["3–5 months", "5–7 months", "8–10 months", "24 months"],
      },
    ],
  },
  {
    section: "RESEARCH & PROPOSAL",
    rows: [
      { label: "Research question development", values: ["✓", "✓", "✓", "✓"] },
      { label: "Thematic literature map", values: ["✓", "✓", "✓", "✓"] },
      { label: "Complete research proposal", values: ["✓", "✓", "✓", "✓"] },
      { label: "Methodology chapter draft", values: ["—", "✓", "✓", "✓"] },
      { label: "Fieldwork design", values: ["—", "—", "✓", "✓"] },
    ],
  },
  {
    section: "SUPERVISOR & APPLICATION",
    rows: [
      {
        label: "Supervisor shortlist & strategy",
        values: ["✓", "✓", "✓", "✓"],
      },
      {
        label: "Personalised outreach emails",
        values: ["3 drafts", "3 drafts", "5+ drafts", "Unlimited"],
      },
      { label: "Application strategy session", values: ["—", "✓", "✓", "✓"] },
      {
        label: "Mock supervisor interview",
        values: ["—", "1 session", "2 sessions", "✓"],
      },
    ],
  },
  {
    section: "POST-OFFER & DOCTORAL LIFE",
    rows: [
      {
        label: "Post-offer transition sessions",
        values: ["—", "—", "3 sessions", "6 sessions"],
      },
      {
        label: "Fieldwork execution support",
        values: ["—", "—", "—", "✓ 8 sessions"],
      },
      {
        label: "Thesis writing mentorship",
        values: ["—", "—", "—", "✓ 14 sessions"],
      },
      { label: "Viva preparation", values: ["—", "—", "—", "✓ 5 sessions"] },
      {
        label: "Year 1 doctoral live support",
        values: ["—", "—", "—", "✓ Full year"],
      },
    ],
  },
  {
    section: "INCLUDED FOR ALL",
    rows: [
      { label: "Scholar Vault access", values: ["✓", "✓", "✓", "✓"] },
      {
        label: "Achievement badges + certificate",
        values: ["✓", "✓", "✓", "✓"],
      },
      {
        label: "Mentor async SLA",
        values: ["48 hours", "48 hours", "24 hours", "24 hours"],
      },
    ],
  },
];

const dbaSections = [
  {
    section: "PRICE & TIME",
    rows: [
      {
        label: "Price after Merit Award + GST",
        values: ["₹1,70,000", "₹2,50,000"],
      },
      { label: "Sessions", values: ["10", "18"] },
      { label: "Duration", values: ["3–5 months", "6–9 months"] },
    ],
  },
  {
    section: "EXECUTIVE DBA CURRICULUM",
    rows: [
      { label: "Diagnostic & problem framing", values: ["✓", "✓"] },
      { label: "Proposal blocks B1–B6", values: ["B1–B3", "Full B1–B6"] },
      { label: "Golden Thread ethics & audit", values: ["✓", "✓"] },
      { label: "Transition & Mock Viva C1–C5", values: ["—", "✓"] },
    ],
  },
  {
    section: "INCLUDED FOR ALL",
    rows: [
      { label: "Scholar Vault access", values: ["✓", "✓"] },
      { label: "Achievement badges + certificate", values: ["✓", "✓"] },
      { label: "Mentor async SLA", values: ["48 hours", "24 hours"] },
    ],
  },
];

export function CompareProgrammesTable() {
  const searchParams = useSearchParams();
  const trackParam = searchParams.get("track");
  const [track, setTrack] = useState<"phd" | "dba">(
    trackParam === "dba" ? "dba" : "phd",
  );

  useEffect(() => {
    setTrack(trackParam === "dba" ? "dba" : "phd");
  }, [trackParam]);

  return (
    <>
      <div className="mt-8 flex justify-center">
        <div
          className="inline-flex rounded-lg bg-[var(--brand-surface)] p-1"
          role="tablist"
          aria-label="Compare programme tracks"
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
            PhD Programmes (4)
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
            DBA Programmes (2)
          </button>
        </div>
      </div>

      <p className="mx-auto mt-4 max-w-2xl rounded-lg border border-[var(--border-subtle)] bg-[var(--card-white)] px-4 py-3 text-center text-sm text-[var(--ink-secondary)]">
        All prices shown after the Merit Award — a recognition applied to every
        accepted scholar, not a promotional discount.
      </p>

      <div className="table-scroll mt-6">
        {track === "phd" ? (
          <table
            className="compare-table"
            aria-label="PhD programme comparison"
          >
            <thead>
              <tr>
                <th scope="col">What&apos;s included</th>
                <th scope="col">
                  <div>IS Rise</div>
                  <div className="mt-1 text-xs font-normal text-[var(--on-dark-muted)]">
                    ₹75,000 + GST
                  </div>
                </th>
                <th scope="col">
                  <span className="mb-1 inline-block rounded-full bg-[var(--brand-gold)] px-2.5 py-0.5 text-[10px] font-extrabold text-[var(--brand-navy)]">
                    ★ RECOMMENDED
                  </span>
                  <div>IS Climb</div>
                  <div className="mt-1 text-xs font-normal text-[var(--on-dark-muted)]">
                    ₹1,10,000 + GST
                  </div>
                </th>
                <th scope="col">
                  <div>IS Crest</div>
                  <div className="mt-1 text-xs font-normal text-[var(--on-dark-muted)]">
                    ₹1,55,000 + GST
                  </div>
                </th>
                <th scope="col">
                  <div>IS Soar</div>
                  <div className="mt-1 text-xs font-normal text-[var(--on-dark-muted)]">
                    ₹2,75,000 + GST
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {phdSections.map((group) => (
                <Fragment key={group.section}>
                  <tr>
                    <th className="compare-section-heading" colSpan={5}>
                      {group.section}
                    </th>
                  </tr>
                  {group.rows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className="font-semibold">
                        {row.label}
                      </th>
                      {row.values.map((val, idx) => (
                        <td
                          key={`${row.label}-${phdColumns[idx] ?? "col"}`}
                          className={
                            val.startsWith("✓")
                              ? "font-bold text-[var(--brand-teal)]"
                              : "text-[var(--ink-secondary)]"
                          }
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        ) : (
          <table
            className="compare-table"
            aria-label="DBA programme comparison"
          >
            <thead>
              <tr>
                <th scope="col">What&apos;s included</th>
                <th scope="col">
                  <span className="badge-dba-focus mb-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold">
                    DBA FOCUS
                  </span>
                  <div>DBA Focus</div>
                  <div className="mt-1 text-xs font-normal text-[var(--on-dark-muted)]">
                    ₹1,70,000 + GST
                  </div>
                </th>
                <th scope="col">
                  <span className="badge-dba-comp mb-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold">
                    DBA COMP
                  </span>
                  <div>DBA Comprehensive</div>
                  <div className="mt-1 text-xs font-normal text-[var(--on-dark-muted)]">
                    ₹2,50,000 + GST
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {dbaSections.map((group) => (
                <Fragment key={group.section}>
                  <tr>
                    <th className="compare-section-heading" colSpan={3}>
                      {group.section}
                    </th>
                  </tr>
                  {group.rows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className="font-semibold">
                        {row.label}
                      </th>
                      {row.values.map((val, idx) => (
                        <td
                          key={`${row.label}-${dbaColumns[idx] ?? "col"}`}
                          className={
                            val.startsWith("✓")
                              ? "font-bold text-[var(--brand-teal)]"
                              : "text-[var(--ink-secondary)]"
                          }
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-10 flex flex-col items-center gap-4 text-center">
        <p className="m-0 max-w-2xl text-sm text-[var(--ink-secondary)]">
          Not sure which programme fits? Every applicant has an admissions
          conversation with a senior Incepto mentor before choosing.
        </p>
        <Link className="button button-teal" href="/contact">
          Begin your application →
        </Link>
      </div>
    </>
  );
}
