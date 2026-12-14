import { z } from "zod";

export const CohortSeasonSchema = z.enum([
  "winter",
  "spring",
  "summer",
  "autumn",
]);
export type CohortSeason = z.infer<typeof CohortSeasonSchema>;

export const CohortStatusSchema = z.enum([
  "open",
  "active",
  "completing",
  "closed",
  "archived",
]);
export type CohortStatus = z.infer<typeof CohortStatusSchema>;

export const CreateCohortRequestSchema = z.object({
  season: CohortSeasonSchema,
  year: z.number().int().min(2024).max(2100),
  programmeId: z.string().uuid().nullable().optional(),
  capacity: z.number().int().min(1).max(500).nullable().optional(),
  defaultMentorId: z.string().min(1).nullable().optional(),
});
export type CreateCohortRequest = z.infer<typeof CreateCohortRequestSchema>;

export const UpdateCohortRequestSchema = z.object({
  status: CohortStatusSchema.optional(),
  capacity: z.number().int().min(1).max(500).nullable().optional(),
  defaultMentorId: z.string().min(1).nullable().optional(),
});
export type UpdateCohortRequest = z.infer<typeof UpdateCohortRequestSchema>;

export const BulkAssignMentorRequestSchema = z.object({
  mentorId: z.string().min(1),
});
export type BulkAssignMentorRequest = z.infer<
  typeof BulkAssignMentorRequestSchema
>;

export const MentorOptionDtoSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
});
export type MentorOptionDto = z.infer<typeof MentorOptionDtoSchema>;

export const CohortSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  season: CohortSeasonSchema,
  year: z.number().int(),
  programmeId: z.string().uuid().nullable(),
  programmeName: z.string().nullable(),
  programmeSlug: z.string().nullable(),
  startsAt: z.string(),
  endsAt: z.string(),
  capacity: z.number().int().nullable(),
  status: CohortStatusSchema,
  defaultMentorId: z.string().nullable(),
  defaultMentorName: z.string().nullable(),
  studentCount: z.number().int().nonnegative(),
  avgProgress: z.number().int().min(0).max(100),
  capacityWarning: z.boolean(),
  createdAt: z.string(),
});
export type CohortSummaryDto = z.infer<typeof CohortSummaryDtoSchema>;

export const CohortsListResponseSchema = z.object({
  cohorts: z.array(CohortSummaryDtoSchema),
  mentors: z.array(MentorOptionDtoSchema),
});
export type CohortsListResponse = z.infer<typeof CohortsListResponseSchema>;
