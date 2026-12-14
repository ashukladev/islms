import { z } from "zod";

export const ProgrammeTypeSchema = z.enum(["phd", "dba"]);
export type ProgrammeType = z.infer<typeof ProgrammeTypeSchema>;

export const DbaTierSchema = z.enum(["focus", "comprehensive"]);
export type DbaTier = z.infer<typeof DbaTierSchema>;

export const PhaseCoverageLevelSchema = z.enum([
  "core",
  "basic",
  "full",
  "foundation",
  "comprehensive_only",
]);
export type PhaseCoverageLevel = z.infer<typeof PhaseCoverageLevelSchema>;

export const PhaseDtoSchema = z.object({
  id: z.string().uuid(),
  programmeId: z.string().uuid(),
  programmeType: ProgrammeTypeSchema,
  phaseNo: z.number().int().min(0),
  blockCode: z.string().min(1).max(10),
  label: z.string().min(1),
  coverageLevel: PhaseCoverageLevelSchema,
  sessionCountMin: z.number().int().min(1),
  sessionCountMax: z.number().int().min(1),
  description: z.string(),
});
export type PhaseDto = z.infer<typeof PhaseDtoSchema>;

export const ProgrammeDtoSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  programmeType: ProgrammeTypeSchema,
  dbaTier: DbaTierSchema.nullable(),
  sessionCountMin: z.number().int().min(1),
  sessionCountMax: z.number().int().min(1),
  durationMonthsMin: z.number().int().min(1),
  durationMonthsMax: z.number().int().min(1),
  feeInr: z.number().int().nonnegative(),
  feeUsd: z.number().int().nonnegative().nullable(),
  summary: z.string(),
  deliverablesSummary: z.string(),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
  phases: z.array(PhaseDtoSchema),
});
export type ProgrammeDto = z.infer<typeof ProgrammeDtoSchema>;

export const ProgrammesListResponseSchema = z.object({
  programmes: z.array(ProgrammeDtoSchema),
});
export type ProgrammesListResponse = z.infer<
  typeof ProgrammesListResponseSchema
>;
