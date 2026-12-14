import { z } from "zod";
import { GOOGLE_MEET_URL_REGEX } from "./admissions.js";
import { ProgrammeTypeSchema } from "./programmes.js";

export const SessionStatusSchema = z.enum([
  "scheduled",
  "completed",
  "cancelled",
  "no_show",
]);
export type SessionStatus = z.infer<typeof SessionStatusSchema>;

export const SessionJoinStateSchema = z.enum([
  "no_url",
  "missing_48h",
  "too_early",
  "active",
  "expired",
  "closed",
]);
export type SessionJoinState = z.infer<typeof SessionJoinStateSchema>;

export const CalendarColourKeySchema = z.enum([
  "navy",
  "blue",
  "yellow",
  "green",
  "purple",
  "slate",
]);
export type CalendarColourKey = z.infer<typeof CalendarColourKeySchema>;

export const MeetUrlSchema = z
  .string()
  .trim()
  .regex(
    GOOGLE_MEET_URL_REGEX,
    "Must be a valid Google Meet URL (https://meet.google.com/xxx-xxxx-xxx)",
  );

export const CreateSessionRequestSchema = z.object({
  enrolmentId: z.string().uuid(),
  phaseId: z.string().uuid(),
  mentorId: z.string().min(1).nullable().optional(),
  sessionType: z.string().trim().min(2).max(80),
  scheduledAt: z.string().datetime({ offset: true }),
  durationMins: z.number().int().min(15).max(240).default(60),
  meetUrl: MeetUrlSchema.nullable().optional(),
});
export type CreateSessionRequest = z.infer<typeof CreateSessionRequestSchema>;

export const UpdateSessionRequestSchema = z.object({
  scheduledAt: z.string().datetime({ offset: true }).optional(),
  durationMins: z.number().int().min(15).max(240).optional(),
  sessionType: z.string().trim().min(2).max(80).optional(),
  phaseId: z.string().uuid().optional(),
  mentorId: z.string().min(1).nullable().optional(),
  meetUrl: MeetUrlSchema.nullable().optional(),
});
export type UpdateSessionRequest = z.infer<typeof UpdateSessionRequestSchema>;

export const AttachMeetUrlRequestSchema = z.object({
  meetUrl: MeetUrlSchema,
});
export type AttachMeetUrlRequest = z.infer<typeof AttachMeetUrlRequestSchema>;

export const CancelSessionRequestSchema = z.object({
  reason: z.string().trim().min(3).max(1000),
});
export type CancelSessionRequest = z.infer<typeof CancelSessionRequestSchema>;

export const UpsertSessionNotesRequestSchema = z.object({
  studentFeedback: z.string().trim().max(10000).nullable().optional(),
  internalNotes: z.string().trim().max(10000).nullable().optional(),
});
export type UpsertSessionNotesRequest = z.infer<
  typeof UpsertSessionNotesRequestSchema
>;

export const SessionSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  studentId: z.string().uuid(),
  studentCode: z.string(),
  studentName: z.string(),
  enrolmentId: z.string().uuid(),
  programmeId: z.string().uuid(),
  programmeName: z.string(),
  programmeType: ProgrammeTypeSchema,
  phaseId: z.string().uuid(),
  phaseNo: z.number().int(),
  blockCode: z.string(),
  phaseLabel: z.string(),
  mentorId: z.string().nullable(),
  mentorName: z.string().nullable(),
  sessionNo: z.number().int(),
  sessionLabel: z.string(),
  sessionType: z.string(),
  scheduledAt: z.string(),
  durationMins: z.number().int(),
  meetUrl: z.string().nullable(),
  meetAddedAt: z.string().nullable(),
  meetAddedBy: z.string().nullable(),
  status: SessionStatusSchema,
  isUpcoming: z.boolean(),
  joinState: SessionJoinStateSchema,
  cancelledReason: z.string().nullable(),
  completedAt: z.string().nullable(),
  hasNotes: z.boolean(),
  hasStudentFeedback: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SessionSummaryDto = z.infer<typeof SessionSummaryDtoSchema>;

export const SessionsListResponseSchema = z.object({
  items: z.array(SessionSummaryDtoSchema),
  total: z.number().int().nonnegative(),
});
export type SessionsListResponse = z.infer<typeof SessionsListResponseSchema>;

export const SessionNotesLogEntryDtoSchema = z.object({
  id: z.string().uuid(),
  sessionNoteId: z.string().uuid(),
  sessionId: z.string().uuid(),
  studentFeedback: z.string().nullable(),
  internalNotes: z.string().nullable(),
  version: z.number().int(),
  editedBy: z.string().nullable(),
  editedByName: z.string().nullable(),
  editedAt: z.string(),
});
export type SessionNotesLogEntryDto = z.infer<
  typeof SessionNotesLogEntryDtoSchema
>;

export const SessionNotesDtoSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
  studentFeedback: z.string().nullable(),
  internalNotes: z.string().nullable(),
  version: z.number().int(),
  createdBy: z.string().nullable(),
  updatedBy: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  history: z.array(SessionNotesLogEntryDtoSchema),
});
export type SessionNotesDto = z.infer<typeof SessionNotesDtoSchema>;

/**
 * Student-safe session notes DTO — strictly excludes internalNotes and edit history (§10B).
 */
export const StudentSessionNoteDtoSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
  studentFeedback: z.string().nullable(),
  updatedAt: z.string(),
});
export type StudentSessionNoteDto = z.infer<typeof StudentSessionNoteDtoSchema>;

export const CalendarMonthQuerySchema = z.object({
  year: z.coerce.number().int().min(2020).max(2100),
  month: z.coerce.number().int().min(1).max(12),
  mentorId: z.string().min(1).optional(),
  programmeId: z.string().uuid().optional(),
});
export type CalendarMonthQuery = z.infer<typeof CalendarMonthQuerySchema>;

export const CalendarSessionDtoSchema = SessionSummaryDtoSchema.extend({
  colourKey: CalendarColourKeySchema,
});
export type CalendarSessionDto = z.infer<typeof CalendarSessionDtoSchema>;

export const CalendarMonthResponseSchema = z.object({
  year: z.number().int(),
  month: z.number().int(),
  items: z.array(CalendarSessionDtoSchema),
});
export type CalendarMonthResponse = z.infer<typeof CalendarMonthResponseSchema>;

export const MentorWorkloadItemSchema = z.object({
  mentorId: z.string(),
  mentorName: z.string(),
  mentorEmail: z.string(),
  phdStudents: z.number().int().nonnegative(),
  dbaStudents: z.number().int().nonnegative(),
  totalStudents: z.number().int().nonnegative(),
  sessionsThisWeek: z.number().int().nonnegative(),
  notesPending: z.number().int().nonnegative(),
  upcomingSessions: z.array(SessionSummaryDtoSchema),
});
export type MentorWorkloadItem = z.infer<typeof MentorWorkloadItemSchema>;

export const MentorWorkloadResponseSchema = z.object({
  self: MentorWorkloadItemSchema.nullable(),
  allMentors: z.array(MentorWorkloadItemSchema),
});
export type MentorWorkloadResponse = z.infer<
  typeof MentorWorkloadResponseSchema
>;
