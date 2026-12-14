import { z } from "zod";
import { DbaTierSchema, ProgrammeTypeSchema } from "./programmes.js";

export const ApplicationStatusSchema = z.enum([
  "received",
  "under_review",
  "shortlisted",
  "interview_scheduled",
  "offer_sent",
  "enrolled",
  "rejected",
]);
export type ApplicationStatus = z.infer<typeof ApplicationStatusSchema>;

export const StudentSourceSchema = z.enum([
  "application",
  "direct",
  "referral",
  "import",
]);
export type StudentSource = z.infer<typeof StudentSourceSchema>;

export const PaymentPlanSchema = z.enum(["full", "50-50", "3-instalment"]);
export type PaymentPlan = z.infer<typeof PaymentPlanSchema>;

export const GOOGLE_MEET_URL_REGEX =
  /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/;

export const ALLOWED_APPLICATION_TRANSITIONS: Record<
  ApplicationStatus,
  readonly ApplicationStatus[]
> = {
  received: ["under_review", "rejected"],
  under_review: ["shortlisted", "rejected"],
  shortlisted: ["interview_scheduled", "rejected"],
  interview_scheduled: ["offer_sent", "rejected"],
  offer_sent: ["enrolled", "rejected"],
  enrolled: [],
  rejected: [],
};

export function canTransitionApplicationStatus(
  from: ApplicationStatus,
  to: ApplicationStatus,
): boolean {
  return ALLOWED_APPLICATION_TRANSITIONS[from].includes(to);
}

export const CreateApplicationRequestSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).nullable().optional(),
  programmeId: z.string().uuid(),
  source: StudentSourceSchema.default("application"),
  researchTopic: z.string().trim().max(500).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
});
export type CreateApplicationRequest = z.infer<
  typeof CreateApplicationRequestSchema
>;

export const TransitionApplicationRequestSchema = z
  .object({
    toStatus: ApplicationStatusSchema,
    reason: z.string().trim().max(1000).nullable().optional(),
    interviewAt: z.string().datetime().nullable().optional(),
    interviewMeetUrl: z
      .string()
      .trim()
      .regex(
        GOOGLE_MEET_URL_REGEX,
        "Interview Meet URL must match https://meet.google.com/xxx-xxxx-xxx",
      )
      .nullable()
      .optional(),
    cohortId: z.string().uuid().nullable().optional(),
    mentorId: z.string().min(1).nullable().optional(),
    paymentPlan: PaymentPlanSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.toStatus === "interview_scheduled" && !data.interviewAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["interviewAt"],
        message:
          "interviewAt is required when transitioning to interview_scheduled",
      });
    }
  });
export type TransitionApplicationRequest = z.infer<
  typeof TransitionApplicationRequestSchema
>;

export const ApplicationStatusLogDtoSchema = z.object({
  id: z.string().uuid(),
  applicationId: z.string().uuid(),
  fromStatus: ApplicationStatusSchema.nullable(),
  toStatus: ApplicationStatusSchema,
  reason: z.string().nullable(),
  actorId: z.string().nullable(),
  actorName: z.string().nullable(),
  createdAt: z.string(),
});
export type ApplicationStatusLogDto = z.infer<
  typeof ApplicationStatusLogDtoSchema
>;

export const ApplicationDtoSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  programmeId: z.string().uuid(),
  programmeName: z.string(),
  programmeSlug: z.string(),
  programmeType: ProgrammeTypeSchema,
  dbaTier: DbaTierSchema.nullable(),
  status: ApplicationStatusSchema,
  source: StudentSourceSchema,
  researchTopic: z.string().nullable(),
  interviewAt: z.string().nullable(),
  interviewMeetUrl: z.string().nullable(),
  notes: z.string().nullable(),
  reviewedBy: z.string().nullable(),
  enrolledStudentId: z.string().uuid().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ApplicationDto = z.infer<typeof ApplicationDtoSchema>;

export const ApplicationsListResponseSchema = z.object({
  applications: z.array(ApplicationDtoSchema),
});
export type ApplicationsListResponse = z.infer<
  typeof ApplicationsListResponseSchema
>;

export const ApplicationDetailResponseSchema = z.object({
  application: ApplicationDtoSchema,
  statusLog: z.array(ApplicationStatusLogDtoSchema),
});
export type ApplicationDetailResponse = z.infer<
  typeof ApplicationDetailResponseSchema
>;
