"use client";

import type { PhaseDto, ProgrammeDto } from "@incepto/contracts";
import { useState } from "react";

const PHD_PHASE_CODES = ["P0", "P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8"];
const DBA_BLOCK_CODES = [
  "D",
  "B1",
  "B2",
  "B3",
  "B4",
  "B5",
  "B6",
  "AUDIT",
  "C1",
  "C2",
  "C3",
  "C4",
  "C5",
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatSessions(min: number, max: number): string {
  return min === max ? `${min} sessions` : `${min}–${max} sessions`;
}

function formatDuration(min: number, max: number): string {
  return min === max ? `${min} months` : `${min}–${max} months`;
}

function renderCoverageCell(phase: PhaseDto | undefined) {
  if (!phase) {
    return <span className="text-[var(--ink-muted)]">—</span>;
  }
  switch (phase.coverageLevel) {
    case "basic":
      return (
        <span className="rounded bg-[var(--gold-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-navy)]">
          Basic ({phase.sessionCountMin})
        </span>
      );
    case "foundation":
      return (
        <span className="rounded bg-[var(--gold-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-navy)]">
          Foundation ({phase.sessionCountMin})
        </span>
      );
    case "full":
      return (
        <span className="rounded bg-[var(--teal-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-teal)]">
          Full ({phase.sessionCountMin})
        </span>
      );
    case "comprehensive_only":
      return (
        <span className="rounded bg-pink-100 px-2 py-0.5 text-xs font-semibold text-pink-900">
          Comp ({formatSessions(phase.sessionCountMin, phase.sessionCountMax)})
        </span>
      );
    default:
      return (
        <span className="rounded bg-[var(--teal-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-teal)]">
          Core ({formatSessions(phase.sessionCountMin, phase.sessionCountMax)})
        </span>
      );
  }
}

export function ProgrammesView({ programmes }: { programmes: ProgrammeDto[] }) {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    programmes[0]?.slug ?? "",
  );

  const phdProgrammes = programmes.filter((p) => p.programmeType === "phd");
  const dbaProgrammes = programmes.filter((p) => p.programmeType === "dba");
  const selectedProgramme =
    programmes.find((p) => p.slug === selectedSlug) ?? programmes[0] ?? null;

  return (
    <div className="space-y-6">
      {/* PhD Programmes */}
      <section className="surface-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="eyebrow m-0">§20A · PHD TRACKS</p>
            <h2 className="mt-1 text-xl font-bold text-[var(--brand-navy)]">
              PhD Programmes (P0–P8)
            </h2>
          </div>
          <span className="text-xs font-semibold text-[var(--ink-secondary)]">
            4 programmes · 13 to 50 sessions
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {phdProgrammes.map((prog) => {
            const isSelected = selectedProgramme?.slug === prog.slug;
            return (
              <button
                key={prog.id}
                type="button"
                onClick={() => setSelectedSlug(prog.slug)}
                className={`warm-card text-left transition ${
                  isSelected
                    ? "ring-2 ring-[var(--brand-teal)]"
                    : "hover:border-[var(--brand-teal)]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--brand-navy)]">
                    {prog.name}
                  </span>
                  <span className="rounded-full bg-[var(--teal-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--brand-teal)]">
                    {formatSessions(prog.sessionCountMin, prog.sessionCountMax)}
                  </span>
                </div>
                <p className="mt-2 text-xs font-semibold text-[var(--ink-secondary)]">
                  {formatDuration(
                    prog.durationMonthsMin,
                    prog.durationMonthsMax,
                  )}{" "}
                  · {formatInr(prog.feeInr)}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-primary)]">
                  {prog.summary}
                </p>
                <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
                  {prog.deliverablesSummary}
                </p>
              </button>
            );
          })}
        </div>

        {/* PhD Phase Coverage Matrix */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-secondary)]">
                <th className="py-2 pr-3 font-bold">Phase</th>
                <th className="py-2 pr-3 font-bold">Name</th>
                {phdProgrammes.map((prog) => (
                  <th key={prog.id} className="py-2 pr-3 font-bold">
                    {prog.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PHD_PHASE_CODES.map((code) => {
                const isSoarExclusive =
                  code === "P6" || code === "P7" || code === "P8";
                const refPhase = phdProgrammes
                  .flatMap((p) => p.phases)
                  .find((ph) => ph.blockCode === code);
                return (
                  <tr
                    key={code}
                    className={`border-b border-[var(--border-subtle)]/60 ${
                      isSoarExclusive ? "bg-slate-50" : ""
                    }`}
                  >
                    <td className="py-2.5 pr-3 font-mono font-bold text-[var(--brand-navy)]">
                      {code}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-[var(--ink-primary)]">
                      {refPhase?.label ?? code}
                    </td>
                    {phdProgrammes.map((prog) => (
                      <td key={prog.id} className="py-2.5 pr-3">
                        {renderCoverageCell(
                          prog.phases.find((ph) => ph.blockCode === code),
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
            Shaded rows (P6–P8) are Incepto Soar exclusive.
          </p>
        </div>
      </section>

      {/* DBA Programmes */}
      <section className="surface-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="eyebrow m-0">§21A · DBA BLOCKS</p>
            <h2 className="mt-1 text-xl font-bold text-[var(--brand-navy)]">
              DBA Programmes (D, B1–B6, ★Audit, C1–C5)
            </h2>
          </div>
          <span className="text-xs font-semibold text-[var(--ink-secondary)]">
            2 tiers · Focus &amp; Comprehensive
          </span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {dbaProgrammes.map((prog) => {
            const isSelected = selectedProgramme?.slug === prog.slug;
            return (
              <button
                key={prog.id}
                type="button"
                onClick={() => setSelectedSlug(prog.slug)}
                className={`warm-card text-left transition ${
                  isSelected
                    ? "ring-2 ring-[var(--brand-teal)]"
                    : "hover:border-[var(--brand-teal)]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--brand-navy)]">
                    {prog.name}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      prog.dbaTier === "comprehensive"
                        ? "badge-dba-comp"
                        : "badge-dba-focus"
                    }`}
                  >
                    {formatSessions(prog.sessionCountMin, prog.sessionCountMax)}
                  </span>
                </div>
                <p className="mt-2 text-xs font-semibold text-[var(--ink-secondary)]">
                  {formatDuration(
                    prog.durationMonthsMin,
                    prog.durationMonthsMax,
                  )}{" "}
                  · {formatInr(prog.feeInr)}
                  {prog.feeUsd
                    ? ` / $${prog.feeUsd.toLocaleString("en-US")}`
                    : ""}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-primary)]">
                  {prog.summary}
                </p>
                <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
                  {prog.deliverablesSummary}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-secondary)]">
                <th className="py-2 pr-3 font-bold">Block</th>
                <th className="py-2 pr-3 font-bold">Name</th>
                {dbaProgrammes.map((prog) => (
                  <th key={prog.id} className="py-2 pr-3 font-bold">
                    {prog.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DBA_BLOCK_CODES.map((code) => {
                const isCompOnly = code.startsWith("C");
                const refBlock = dbaProgrammes
                  .flatMap((p) => p.phases)
                  .find((ph) => ph.blockCode === code);
                return (
                  <tr
                    key={code}
                    className={`border-b border-[var(--border-subtle)]/60 ${
                      isCompOnly ? "bg-pink-50/70" : ""
                    }`}
                  >
                    <td className="py-2.5 pr-3 font-mono font-bold text-[var(--brand-navy)]">
                      {code === "AUDIT" ? "★ AUDIT" : code}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-[var(--ink-primary)]">
                      {refBlock?.label ?? code}
                    </td>
                    {dbaProgrammes.map((prog) => (
                      <td key={prog.id} className="py-2.5 pr-3">
                        {renderCoverageCell(
                          prog.phases.find((ph) => ph.blockCode === code),
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
            Pink rows (C1–C5) are DBA Comprehensive exclusive.
          </p>
        </div>
      </section>

      {/* Selected Programme Phase Breakdown */}
      {selectedProgramme ? (
        <section className="surface-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="eyebrow m-0">SEQUENCE TIMELINE</p>
              <h2 className="mt-1 text-lg font-bold text-[var(--brand-navy)]">
                {selectedProgramme.name} — Ordered{" "}
                {selectedProgramme.programmeType === "dba"
                  ? "Blocks"
                  : "Phases"}
              </h2>
            </div>
            <span className="text-xs font-semibold text-[var(--ink-secondary)]">
              Advancement requires admin confirmation (no skipping)
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {selectedProgramme.phases.map((phase) => (
              <div key={phase.id} className="warm-card p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--brand-navy)]">
                    {phase.blockCode === "AUDIT" ? "★ AUDIT" : phase.blockCode}
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--brand-teal)]">
                    {formatSessions(
                      phase.sessionCountMin,
                      phase.sessionCountMax,
                    )}
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold text-[var(--ink-primary)]">
                  {phase.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {phase.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
