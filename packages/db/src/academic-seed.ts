import { eq } from "drizzle-orm";
import type { Database } from "./client.js";
import {
  type AchievementTriggerEvent,
  achievementTypes,
  type DbaTier,
  type PhaseCoverageLevel,
  type ProgrammeType,
  phases,
  programmes,
} from "./schema.js";

interface SeedPhaseInput {
  phaseNo: number;
  blockCode: string;
  label: string;
  coverageLevel: PhaseCoverageLevel;
  sessionCountMin: number;
  sessionCountMax: number;
  description: string;
}

interface SeedProgrammeInput {
  slug: string;
  name: string;
  programmeType: ProgrammeType;
  dbaTier: DbaTier | null;
  sessionCountMin: number;
  sessionCountMax: number;
  durationMonthsMin: number;
  durationMonthsMax: number;
  feeInr: number;
  feeUsd: number | null;
  summary: string;
  deliverablesSummary: string;
  sortOrder: number;
  phases: SeedPhaseInput[];
}

const DBA_FOCUS_BLOCKS: SeedPhaseInput[] = [
  {
    phaseNo: 0,
    blockCode: "D",
    label: "Diagnostic & Problem Framing",
    coverageLevel: "core",
    sessionCountMin: 1,
    sessionCountMax: 2,
    description:
      "Define professional context, the real-world problem, and DBA's unique contribution.",
  },
  {
    phaseNo: 1,
    blockCode: "B1",
    label: "Problem Statement",
    coverageLevel: "core",
    sessionCountMin: 1,
    sessionCountMax: 2,
    description:
      "Articulate what is broken, why it matters, and why you are the right researcher.",
  },
  {
    phaseNo: 2,
    blockCode: "B2",
    label: "Literature & Gap",
    coverageLevel: "core",
    sessionCountMin: 1,
    sessionCountMax: 2,
    description:
      "Practitioner and academic literature review; what is known, unknown, practically missing.",
  },
  {
    phaseNo: 3,
    blockCode: "B3",
    label: "Research Question",
    coverageLevel: "core",
    sessionCountMin: 1,
    sessionCountMax: 1,
    description:
      "Precise, answerable research question grounded in professional practice.",
  },
  {
    phaseNo: 4,
    blockCode: "B4",
    label: "Methodology",
    coverageLevel: "core",
    sessionCountMin: 1,
    sessionCountMax: 2,
    description:
      "Action research, case study, or mixed methods design appropriate to management practice.",
  },
  {
    phaseNo: 5,
    blockCode: "B5",
    label: "Contribution to Practice",
    coverageLevel: "core",
    sessionCountMin: 1,
    sessionCountMax: 1,
    description: "Original contribution to management practice and theory.",
  },
  {
    phaseNo: 6,
    blockCode: "B6",
    label: "Feasibility & Ethics",
    coverageLevel: "core",
    sessionCountMin: 1,
    sessionCountMax: 1,
    description: "Institutional access, ethics, and timeline feasibility.",
  },
  {
    phaseNo: 7,
    blockCode: "AUDIT",
    label: "Golden Thread Audit",
    coverageLevel: "core",
    sessionCountMin: 1,
    sessionCountMax: 1,
    description:
      "Full proposal review — verifying every block connects coherently from problem to contribution.",
  },
];

const DBA_COMPREHENSIVE_EXTRAS: SeedPhaseInput[] = [
  {
    phaseNo: 8,
    blockCode: "C1",
    label: "Programme Selection & Fit",
    coverageLevel: "comprehensive_only",
    sessionCountMin: 2,
    sessionCountMax: 3,
    description:
      "Best-fit DBA programmes globally — research focus, supervisor alignment, format.",
  },
  {
    phaseNo: 9,
    blockCode: "C2",
    label: "Supervisor Matching",
    coverageLevel: "comprehensive_only",
    sessionCountMin: 2,
    sessionCountMax: 2,
    description:
      "Research potential supervisors, craft tailored outreach, and manage responses.",
  },
  {
    phaseNo: 10,
    blockCode: "C3",
    label: "SOP & Academic CV",
    coverageLevel: "comprehensive_only",
    sessionCountMin: 2,
    sessionCountMax: 2,
    description:
      "Statement of Purpose and CV shaped for doctoral admissions panels.",
  },
  {
    phaseNo: 11,
    blockCode: "C4",
    label: "Interview Preparation",
    coverageLevel: "comprehensive_only",
    sessionCountMin: 2,
    sessionCountMax: 2,
    description: "Mock interviews, panel Q&A practice, admissions confidence.",
  },
  {
    phaseNo: 12,
    blockCode: "C5",
    label: "Early-Doctorate Transition",
    coverageLevel: "comprehensive_only",
    sessionCountMin: 2,
    sessionCountMax: 3,
    description:
      "First-semester support — supervisor expectations and workload as a senior professional.",
  },
];

export const CANONICAL_PROGRAMMES: SeedProgrammeInput[] = [
  {
    slug: "phd-rise",
    name: "Incepto Rise",
    programmeType: "phd",
    dbaTier: null,
    sessionCountMin: 13,
    sessionCountMax: 13,
    durationMonthsMin: 3,
    durationMonthsMax: 5,
    feeInr: 75000,
    feeUsd: null,
    summary: "P0–P4 (Basic) · Ends at Supervisor Strategy",
    deliverablesSummary: "4 deliverables · 2 reviews · 3 approval gates",
    sortOrder: 1,
    phases: [
      {
        phaseNo: 0,
        blockCode: "P0",
        label: "Integrity & Orientation",
        coverageLevel: "core",
        sessionCountMin: 2,
        sessionCountMax: 2,
        description:
          "Academic integrity, research readiness, and milestone setup.",
      },
      {
        phaseNo: 1,
        blockCode: "P1",
        label: "Research Idea",
        coverageLevel: "core",
        sessionCountMin: 3,
        sessionCountMax: 3,
        description:
          "Topic framing, problem formulation, and research questions.",
      },
      {
        phaseNo: 2,
        blockCode: "P2",
        label: "Literature",
        coverageLevel: "core",
        sessionCountMin: 3,
        sessionCountMax: 3,
        description:
          "Systematic literature synthesis and research gap positioning.",
      },
      {
        phaseNo: 3,
        blockCode: "P3",
        label: "Full Research Proposal",
        coverageLevel: "core",
        sessionCountMin: 3,
        sessionCountMax: 3,
        description: "Complete doctoral research proposal drafting and review.",
      },
      {
        phaseNo: 4,
        blockCode: "P4",
        label: "Supervisor Strategy",
        coverageLevel: "basic",
        sessionCountMin: 2,
        sessionCountMax: 2,
        description:
          "Basic supervisor shortlisting and initial outreach strategy.",
      },
    ],
  },
  {
    slug: "phd-climb",
    name: "Incepto Climb",
    programmeType: "phd",
    dbaTier: null,
    sessionCountMin: 18,
    sessionCountMax: 18,
    durationMonthsMin: 5,
    durationMonthsMax: 7,
    feeInr: 110000,
    feeUsd: null,
    summary: "P0–P4 (Full) + P5 Foundation · Methodology intro",
    deliverablesSummary: "6 deliverables · 3 reviews · 4 approval gates",
    sortOrder: 2,
    phases: [
      {
        phaseNo: 0,
        blockCode: "P0",
        label: "Integrity & Orientation",
        coverageLevel: "core",
        sessionCountMin: 2,
        sessionCountMax: 2,
        description:
          "Academic integrity, research readiness, and milestone setup.",
      },
      {
        phaseNo: 1,
        blockCode: "P1",
        label: "Research Idea",
        coverageLevel: "core",
        sessionCountMin: 3,
        sessionCountMax: 3,
        description:
          "Topic framing, problem formulation, and research questions.",
      },
      {
        phaseNo: 2,
        blockCode: "P2",
        label: "Literature",
        coverageLevel: "core",
        sessionCountMin: 3,
        sessionCountMax: 3,
        description:
          "Systematic literature synthesis and research gap positioning.",
      },
      {
        phaseNo: 3,
        blockCode: "P3",
        label: "Full Research Proposal",
        coverageLevel: "core",
        sessionCountMin: 4,
        sessionCountMax: 4,
        description: "Complete doctoral research proposal drafting and review.",
      },
      {
        phaseNo: 4,
        blockCode: "P4",
        label: "Supervisor Strategy",
        coverageLevel: "full",
        sessionCountMin: 4,
        sessionCountMax: 4,
        description:
          "Full supervisor matching, outreach, and methodology intro.",
      },
      {
        phaseNo: 5,
        blockCode: "P5",
        label: "Methodology Chapter",
        coverageLevel: "foundation",
        sessionCountMin: 2,
        sessionCountMax: 2,
        description: "Foundation-level research methodology design.",
      },
    ],
  },
  {
    slug: "phd-crest",
    name: "Incepto Crest",
    programmeType: "phd",
    dbaTier: null,
    sessionCountMin: 24,
    sessionCountMax: 24,
    durationMonthsMin: 8,
    durationMonthsMax: 10,
    feeInr: 155000,
    feeUsd: null,
    summary: "P0–P5 (Full) · Methodology chapter draft approved",
    deliverablesSummary: "8 deliverables · 5 reviews · 5 approval gates",
    sortOrder: 3,
    phases: [
      {
        phaseNo: 0,
        blockCode: "P0",
        label: "Integrity & Orientation",
        coverageLevel: "core",
        sessionCountMin: 2,
        sessionCountMax: 2,
        description:
          "Academic integrity, research readiness, and milestone setup.",
      },
      {
        phaseNo: 1,
        blockCode: "P1",
        label: "Research Idea",
        coverageLevel: "core",
        sessionCountMin: 4,
        sessionCountMax: 4,
        description:
          "Topic framing, problem formulation, and research questions.",
      },
      {
        phaseNo: 2,
        blockCode: "P2",
        label: "Literature",
        coverageLevel: "core",
        sessionCountMin: 3,
        sessionCountMax: 3,
        description:
          "Systematic literature synthesis and research gap positioning.",
      },
      {
        phaseNo: 3,
        blockCode: "P3",
        label: "Full Research Proposal",
        coverageLevel: "core",
        sessionCountMin: 4,
        sessionCountMax: 4,
        description: "Complete doctoral research proposal drafting and review.",
      },
      {
        phaseNo: 4,
        blockCode: "P4",
        label: "Supervisor Strategy",
        coverageLevel: "full",
        sessionCountMin: 5,
        sessionCountMax: 5,
        description:
          "Full supervisor matching, outreach, and methodology intro.",
      },
      {
        phaseNo: 5,
        blockCode: "P5",
        label: "Methodology Chapter",
        coverageLevel: "full",
        sessionCountMin: 6,
        sessionCountMax: 6,
        description: "Full methodology chapter draft and approval.",
      },
    ],
  },
  {
    slug: "phd-soar",
    name: "Incepto Soar",
    programmeType: "phd",
    dbaTier: null,
    sessionCountMin: 50,
    sessionCountMax: 50,
    durationMonthsMin: 24,
    durationMonthsMax: 24,
    feeInr: 275000,
    feeUsd: null,
    summary: "P0–P8 · Full PhD journey to Viva",
    deliverablesSummary: "12+ deliverables · 10+ reviews · 8 approval gates",
    sortOrder: 4,
    phases: [
      {
        phaseNo: 0,
        blockCode: "P0",
        label: "Integrity & Orientation",
        coverageLevel: "core",
        sessionCountMin: 2,
        sessionCountMax: 2,
        description:
          "Academic integrity, research readiness, and milestone setup.",
      },
      {
        phaseNo: 1,
        blockCode: "P1",
        label: "Research Idea",
        coverageLevel: "core",
        sessionCountMin: 4,
        sessionCountMax: 4,
        description:
          "Topic framing, problem formulation, and research questions.",
      },
      {
        phaseNo: 2,
        blockCode: "P2",
        label: "Literature",
        coverageLevel: "core",
        sessionCountMin: 4,
        sessionCountMax: 4,
        description:
          "Systematic literature synthesis and research gap positioning.",
      },
      {
        phaseNo: 3,
        blockCode: "P3",
        label: "Full Research Proposal",
        coverageLevel: "core",
        sessionCountMin: 5,
        sessionCountMax: 5,
        description: "Complete doctoral research proposal drafting and review.",
      },
      {
        phaseNo: 4,
        blockCode: "P4",
        label: "Supervisor Strategy",
        coverageLevel: "full",
        sessionCountMin: 5,
        sessionCountMax: 5,
        description:
          "Full supervisor matching, outreach, and methodology intro.",
      },
      {
        phaseNo: 5,
        blockCode: "P5",
        label: "Methodology Chapter",
        coverageLevel: "full",
        sessionCountMin: 6,
        sessionCountMax: 6,
        description: "Full methodology chapter draft and approval.",
      },
      {
        phaseNo: 6,
        blockCode: "P6",
        label: "Data & Fieldwork",
        coverageLevel: "core",
        sessionCountMin: 8,
        sessionCountMax: 8,
        description: "Data collection, fieldwork execution, and analysis.",
      },
      {
        phaseNo: 7,
        blockCode: "P7",
        label: "Writing (Chapter by Chapter)",
        coverageLevel: "core",
        sessionCountMin: 10,
        sessionCountMax: 10,
        description:
          "Thesis chapter drafting, synthesis, and editorial review.",
      },
      {
        phaseNo: 8,
        blockCode: "P8",
        label: "Viva Preparation",
        coverageLevel: "core",
        sessionCountMin: 6,
        sessionCountMax: 6,
        description: "Mock viva defense, examiner Q&A, and final readiness.",
      },
    ],
  },
  {
    slug: "dba-focus",
    name: "DBA Focus",
    programmeType: "dba",
    dbaTier: "focus",
    sessionCountMin: 8,
    sessionCountMax: 10,
    durationMonthsMin: 2,
    durationMonthsMax: 4,
    feeInr: 200000,
    feeUsd: 2800,
    summary: "D · B1–B6 · ★ Audit · All 8 blocks",
    deliverablesSummary:
      "For candidates with clear professional problem & institutional access",
    sortOrder: 5,
    phases: DBA_FOCUS_BLOCKS,
  },
  {
    slug: "dba-comprehensive",
    name: "DBA Comprehensive",
    programmeType: "dba",
    dbaTier: "comprehensive",
    sessionCountMin: 16,
    sessionCountMax: 20,
    durationMonthsMin: 5,
    durationMonthsMax: 8,
    feeInr: 240000,
    feeUsd: 3200,
    summary: "All Focus blocks + C1–C5 (Programme Selection → Transition)",
    deliverablesSummary:
      "For candidates who need programme matching & application support",
    sortOrder: 6,
    phases: [...DBA_FOCUS_BLOCKS, ...DBA_COMPREHENSIVE_EXTRAS],
  },
];

export async function seedAcademicCatalogue(db: Database): Promise<void> {
  for (const item of CANONICAL_PROGRAMMES) {
    await db
      .insert(programmes)
      .values({
        slug: item.slug,
        name: item.name,
        programmeType: item.programmeType,
        dbaTier: item.dbaTier,
        sessionCountMin: item.sessionCountMin,
        sessionCountMax: item.sessionCountMax,
        durationMonthsMin: item.durationMonthsMin,
        durationMonthsMax: item.durationMonthsMax,
        feeInr: item.feeInr,
        feeUsd: item.feeUsd,
        summary: item.summary,
        deliverablesSummary: item.deliverablesSummary,
        sortOrder: item.sortOrder,
      })
      .onConflictDoNothing({ target: programmes.slug });

    const [prog] = await db
      .select({ id: programmes.id })
      .from(programmes)
      .where(eq(programmes.slug, item.slug))
      .limit(1);

    if (!prog) {
      continue;
    }

    for (const phase of item.phases) {
      await db
        .insert(phases)
        .values({
          programmeId: prog.id,
          programmeType: item.programmeType,
          phaseNo: phase.phaseNo,
          blockCode: phase.blockCode,
          label: phase.label,
          coverageLevel: phase.coverageLevel,
          sessionCountMin: phase.sessionCountMin,
          sessionCountMax: phase.sessionCountMax,
          description: phase.description,
        })
        .onConflictDoNothing({
          target: [phases.programmeId, phases.blockCode],
        });
    }
  }
}

export interface AchievementTypeSeedItem {
  slug: string;
  title: string;
  description: string;
  icon: string;
  triggerEvent: AchievementTriggerEvent;
  sortOrder: number;
}

export const CANONICAL_ACHIEVEMENT_TYPES: AchievementTypeSeedItem[] = [
  {
    slug: "programme-enrolled",
    title: "Scholar Enrolled",
    description: "Enrolled in an Incepto Scholars doctoral programme.",
    icon: "🎓",
    triggerEvent: "programme_enrolled",
    sortOrder: 1,
  },
  {
    slug: "first-session",
    title: "First Session",
    description: "Completed the first mentoring session.",
    icon: "🌱",
    triggerEvent: "session_completed",
    sortOrder: 2,
  },
  {
    slug: "phase-complete",
    title: "Phase Milestone",
    description: "Completed an academic phase or DBA block.",
    icon: "🗺️",
    triggerEvent: "phase_completed",
    sortOrder: 3,
  },
  {
    slug: "document-pro",
    title: "Document Pro",
    description: "Uploaded a research or milestone document.",
    icon: "⭐",
    triggerEvent: "document_uploaded",
    sortOrder: 4,
  },
  {
    slug: "goal-setter",
    title: "Goal Setter",
    description: "Defined doctoral career and research goals.",
    icon: "🧭",
    triggerEvent: "goal_set",
    sortOrder: 5,
  },
];

export async function seedAchievementTypes(db: Database): Promise<void> {
  for (const item of CANONICAL_ACHIEVEMENT_TYPES) {
    await db
      .insert(achievementTypes)
      .values(item)
      .onConflictDoNothing({ target: achievementTypes.slug });
  }
}
