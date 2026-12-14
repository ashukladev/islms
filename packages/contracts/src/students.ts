import { z } from "zod";
import { PaymentPlanSchema, StudentSourceSchema } from "./admissions.js";
import { DbaTierSchema, ProgrammeTypeSchema } from "./programmes.js";

export const EnrolmentStatusSchema = z.enum([
  "active",
  "deferred",
  "reactivated",
  "completed",
  "withdrawn",
  "suspended",
  "archived",
]);
export type EnrolmentStatus = z.infer<typeof EnrolmentStatusSchema>;

export const PhaseAssignmentStatusSchema = z.enum([
  "locked",
  "in_progress",
  "completed",
  "paused",
]);
export type PhaseAssignmentStatus = z.infer<typeof PhaseAssignmentStatusSchema>;

export const PaymentStatusSchema = z.enum([
  "pending",
  "paid",
  "overdue",
  "waived",
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export const PaymentModeSchema = z.enum([
  "bank_transfer",
  "upi",
  "card",
  "cash",
  "other",
]);
export type PaymentMode = z.infer<typeof PaymentModeSchema>;

export const EnrolStudentRequestSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).nullable().optional(),
  source: StudentSourceSchema.default("direct"),
  notes: z.string().trim().max(2000).nullable().optional(),
  programmeId: z.string().uuid(),
  cohortId: z.string().uuid().nullable().optional(),
  mentorId: z.string().min(1).nullable().optional(),
  paymentPlan: PaymentPlanSchema.default("full"),
  applicationId: z.string().uuid().nullable().optional(),
});
export type EnrolStudentRequest = z.infer<typeof EnrolStudentRequestSchema>;

export const UpdateStudentRequestSchema = z.object({
  fullName: z.string().trim().min(2).max(160).optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});
export type UpdateStudentRequest = z.infer<typeof UpdateStudentRequestSchema>;

export const ReassignEnrolmentRequestSchema = z.object({
  cohortId: z.string().uuid().nullable().optional(),
  mentorId: z.string().min(1).nullable().optional(),
  programmeId: z.string().uuid().optional(),
  reason: z.string().trim().max(1000).nullable().optional(),
});
export type ReassignEnrolmentRequest = z.infer<
  typeof ReassignEnrolmentRequestSchema
>;

export const TransitionEnrolmentRequestSchema = z.object({
  status: EnrolmentStatusSchema,
  reason: z.string().trim().max(1000).nullable().optional(),
});
export type TransitionEnrolmentRequest = z.infer<
  typeof TransitionEnrolmentRequestSchema
>;

export const DimsScoreSchema = z.number().int().min(1).max(5);

export const UpsertDimsRequestSchema = z.object({
  designScore: DimsScoreSchema,
  inquiryScore: DimsScoreSchema,
  methodologyScore: DimsScoreSchema,
  scholarlyWritingScore: DimsScoreSchema,
  synthesisScore: DimsScoreSchema,
  notes: z.string().trim().max(2000).nullable().optional(),
});
export type UpsertDimsRequest = z.infer<typeof UpsertDimsRequestSchema>;

export const StudentSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  studentCode: z.string(),
  userId: z.string().nullable(),
  fullName: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  source: StudentSourceSchema,
  activeEnrolmentId: z.string().uuid().nullable(),
  programmeId: z.string().uuid().nullable(),
  programmeName: z.string().nullable(),
  programmeType: ProgrammeTypeSchema.nullable(),
  dbaTier: DbaTierSchema.nullable(),
  cohortId: z.string().uuid().nullable(),
  cohortName: z.string().nullable(),
  mentorId: z.string().nullable(),
  mentorName: z.string().nullable(),
  enrolmentStatus: EnrolmentStatusSchema.nullable(),
  currentBlockCode: z.string().nullable(),
  currentPhaseLabel: z.string().nullable(),
  progressPct: z.number().int().min(0).max(100),
  enrolledAt: z.string().nullable(),
  createdAt: z.string(),
});
export type StudentSummaryDto = z.infer<typeof StudentSummaryDtoSchema>;

export const StudentsListResponseSchema = z.object({
  students: z.array(StudentSummaryDtoSchema),
});
export type StudentsListResponse = z.infer<typeof StudentsListResponseSchema>;

export const PhaseAssignmentDtoSchema = z.object({
  id: z.string().uuid(),
  enrolmentId: z.string().uuid(),
  phaseId: z.string().uuid(),
  phaseNo: z.number().int(),
  blockCode: z.string(),
  label: z.string(),
  programmeType: ProgrammeTypeSchema,
  coverageLevel: z.string(),
  status: PhaseAssignmentStatusSchema,
  startedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  resumedAt: z.string().nullable(),
  resumeReason: z.string().nullable(),
});
export type PhaseAssignmentDto = z.infer<typeof PhaseAssignmentDtoSchema>;

export const DimsResponseDtoSchema = z.object({
  id: z.string().uuid(),
  enrolmentId: z.string().uuid(),
  designScore: DimsScoreSchema,
  inquiryScore: DimsScoreSchema,
  methodologyScore: DimsScoreSchema,
  scholarlyWritingScore: DimsScoreSchema,
  synthesisScore: DimsScoreSchema,
  notes: z.string().nullable(),
  assessedBy: z.string().nullable(),
  assessedAt: z.string(),
});
export type DimsResponseDto = z.infer<typeof DimsResponseDtoSchema>;

export const EnrolmentEventDtoSchema = z.object({
  id: z.string().uuid(),
  enrolmentId: z.string().uuid(),
  eventType: z.string(),
  payload: z.record(z.string(), z.unknown()),
  actorId: z.string().nullable(),
  createdAt: z.string(),
});
export type EnrolmentEventDto = z.infer<typeof EnrolmentEventDtoSchema>;

export const PaymentRecordDtoSchema = z.object({
  id: z.string().uuid(),
  enrolmentId: z.string().uuid(),
  instalmentNo: z.number().int(),
  amountDue: z.number().int(),
  amountPaid: z.number().int(),
  currency: z.string(),
  dueDate: z.string(),
  paidAt: z.string().nullable(),
  status: PaymentStatusSchema,
  paymentMode: PaymentModeSchema.nullable(),
  invoiceNo: z.string().nullable(),
  notes: z.string().nullable(),
});
export type PaymentRecordDto = z.infer<typeof PaymentRecordDtoSchema>;

export const EnrolmentDetailDtoSchema = z.object({
  id: z.string().uuid(),
  studentId: z.string().uuid(),
  programmeId: z.string().uuid(),
  programmeName: z.string(),
  programmeSlug: z.string(),
  programmeType: ProgrammeTypeSchema,
  dbaTier: DbaTierSchema.nullable(),
  cohortId: z.string().uuid().nullable(),
  cohortName: z.string().nullable(),
  applicationId: z.string().uuid().nullable(),
  mentorId: z.string().nullable(),
  mentorName: z.string().nullable(),
  paymentPlan: PaymentPlanSchema,
  status: EnrolmentStatusSchema,
  enrolledAt: z.string(),
  withdrawnAt: z.string().nullable(),
  archivedAt: z.string().nullable(),
  phaseAssignments: z.array(PhaseAssignmentDtoSchema),
  dims: DimsResponseDtoSchema.nullable(),
  events: z.array(EnrolmentEventDtoSchema),
  payments: z.array(PaymentRecordDtoSchema),
});
export type EnrolmentDetailDto = z.infer<typeof EnrolmentDetailDtoSchema>;

export const StudentDetailResponseSchema = z.object({
  student: z.object({
    id: z.string().uuid(),
    studentCode: z.string(),
    userId: z.string().nullable(),
    fullName: z.string(),
    email: z.string().email(),
    phone: z.string().nullable(),
    source: StudentSourceSchema,
    notes: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
  }),
  enrolments: z.array(EnrolmentDetailDtoSchema),
});
export type StudentDetailResponse = z.infer<typeof StudentDetailResponseSchema>;

export const EnrolStudentResponseSchema = z.object({
  studentId: z.string().uuid(),
  studentCode: z.string(),
  enrolmentId: z.string().uuid(),
  userId: z.string(),
  mentorActiveCount: z.number().int().nonnegative(),
  mentorLoadWarning: z.boolean(),
});
export type EnrolStudentResponse = z.infer<typeof EnrolStudentResponseSchema>;
