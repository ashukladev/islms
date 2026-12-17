import { z } from "zod";
import { UserRoleSchema } from "./auth.js";
import { ProgrammeTypeSchema } from "./programmes.js";
import { PaymentModeSchema, PaymentStatusSchema } from "./students.js";

// --- §30C Payments ---

export const PaymentListItemDtoSchema = z.object({
  id: z.string().uuid(),
  enrolmentId: z.string().uuid(),
  studentId: z.string().uuid(),
  studentName: z.string(),
  studentCode: z.string(),
  programmeName: z.string(),
  paymentPlan: z.string(),
  instalmentNo: z.number().int().positive(),
  amountDue: z.number().int().nonnegative(),
  amountPaid: z.number().int().nonnegative(),
  currency: z.string(),
  dueDate: z.string(),
  paidAt: z.string().nullable(),
  status: PaymentStatusSchema,
  paymentMode: PaymentModeSchema.nullable(),
  invoiceNo: z.string().nullable(),
  notes: z.string().nullable(),
});
export type PaymentListItemDto = z.infer<typeof PaymentListItemDtoSchema>;

export const PaymentsOverviewResponseSchema = z.object({
  kpis: z.object({
    receivedQuarterInr: z.number().int().nonnegative(),
    pendingInr: z.number().int().nonnegative(),
    overdueInr: z.number().int().nonnegative(),
    overdueCount: z.number().int().nonnegative(),
    activePayingStudents: z.number().int().nonnegative(),
  }),
  records: z.array(PaymentListItemDtoSchema),
});
export type PaymentsOverviewResponse = z.infer<
  typeof PaymentsOverviewResponseSchema
>;

export const RecordPaymentRequestSchema = z.object({
  amountPaid: z.number().int().nonnegative(),
  paymentMode: PaymentModeSchema.optional(),
  paidAt: z.string().datetime({ offset: true }).optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  waive: z.boolean().default(false),
});
export type RecordPaymentRequest = z.infer<typeof RecordPaymentRequestSchema>;

// --- §14A Notifications ---

export const NotificationTypeSchema = z.enum([
  "welcome",
  "offer_sent",
  "rejection",
  "session_upcoming",
  "session_meet_added",
  "meet_missing",
  "payment_due",
  "programme_complete",
  "phase_reopened",
  "document_shared",
  "phase_complete",
  "admin_manual",
]);
export type NotificationType = z.infer<typeof NotificationTypeSchema>;

export const NotificationDtoSchema = z.object({
  id: z.string().uuid(),
  studentId: z.string().uuid().nullable(),
  studentName: z.string().nullable(),
  userId: z.string().nullable(),
  adminOnly: z.boolean(),
  type: NotificationTypeSchema,
  title: z.string(),
  body: z.string(),
  readAt: z.string().nullable(),
  actionUrl: z.string().nullable(),
  createdAt: z.string(),
});
export type NotificationDto = z.infer<typeof NotificationDtoSchema>;

export const NotificationsListResponseSchema = z.object({
  items: z.array(NotificationDtoSchema),
  unreadCount: z.number().int().nonnegative(),
});
export type NotificationsListResponse = z.infer<
  typeof NotificationsListResponseSchema
>;

export const SendManualNotificationRequestSchema = z
  .object({
    target: z.enum(["student", "cohort", "all_active"]),
    studentId: z.string().uuid().optional(),
    cohortId: z.string().uuid().optional(),
    title: z.string().trim().min(2).max(160),
    body: z.string().trim().min(2).max(2000),
    actionUrl: z.string().trim().max(300).nullable().optional(),
  })
  .refine((v) => v.target !== "student" || Boolean(v.studentId), {
    message: "studentId is required when target is student",
  })
  .refine((v) => v.target !== "cohort" || Boolean(v.cohortId), {
    message: "cohortId is required when target is cohort",
  });
export type SendManualNotificationRequest = z.infer<
  typeof SendManualNotificationRequestSchema
>;

export const NotificationRecipientPreviewRequestSchema = z.object({
  target: z.enum(["student", "cohort", "all_active"]),
  studentId: z.string().uuid().optional(),
  cohortId: z.string().uuid().optional(),
});
export type NotificationRecipientPreviewRequest = z.infer<
  typeof NotificationRecipientPreviewRequestSchema
>;

export const NotificationRecipientPreviewResponseSchema = z.object({
  count: z.number().int().nonnegative(),
  recipients: z.array(
    z.object({
      studentId: z.string().uuid(),
      fullName: z.string(),
      studentCode: z.string(),
    }),
  ),
});
export type NotificationRecipientPreviewResponse = z.infer<
  typeof NotificationRecipientPreviewResponseSchema
>;

// --- Assessments (Threshold 1 / Threshold 2) ---

export const AssessmentThresholdSchema = z.enum(["t1", "t2"]);
export type AssessmentThreshold = z.infer<typeof AssessmentThresholdSchema>;

export const AssessmentStatusSchema = z.enum([
  "pending",
  "approved",
  "revisions_required",
  "rejected",
]);
export type AssessmentStatus = z.infer<typeof AssessmentStatusSchema>;

export const AssessmentReviewDtoSchema = z.object({
  id: z.string().uuid(),
  enrolmentId: z.string().uuid(),
  studentId: z.string().uuid(),
  studentName: z.string(),
  studentCode: z.string(),
  programmeName: z.string(),
  threshold: AssessmentThresholdSchema,
  status: AssessmentStatusSchema,
  score: z.number().int().min(0).max(100).nullable(),
  submissionSummary: z.string().nullable(),
  submittedAt: z.string(),
  reviewerId: z.string().nullable(),
  reviewerName: z.string().nullable(),
  reviewerNotes: z.string().nullable(),
  reviewedAt: z.string().nullable(),
});
export type AssessmentReviewDto = z.infer<typeof AssessmentReviewDtoSchema>;

export const AssessmentsListResponseSchema = z.object({
  items: z.array(AssessmentReviewDtoSchema),
  total: z.number().int().nonnegative(),
});
export type AssessmentsListResponse = z.infer<
  typeof AssessmentsListResponseSchema
>;

export const SubmitAssessmentRequestSchema = z.object({
  enrolmentId: z.string().uuid(),
  threshold: AssessmentThresholdSchema,
  submissionSummary: z.string().trim().min(5).max(2000),
});
export type SubmitAssessmentRequest = z.infer<
  typeof SubmitAssessmentRequestSchema
>;

export const ReviewAssessmentRequestSchema = z.object({
  status: z.enum(["approved", "revisions_required", "rejected"]),
  score: z.number().int().min(0).max(100).nullable().optional(),
  reviewerNotes: z.string().trim().min(5).max(2000),
});
export type ReviewAssessmentRequest = z.infer<
  typeof ReviewAssessmentRequestSchema
>;

// --- Dashboard Home ---

export const DashboardSlaAlertSchema = z.object({
  kind: z.enum([
    "missing_meet",
    "overdue_payment",
    "pending_assessment",
    "no_sessions_booked",
  ]),
  severity: z.enum(["amber", "red"]),
  title: z.string(),
  detail: z.string(),
  actionUrl: z.string(),
});
export type DashboardSlaAlert = z.infer<typeof DashboardSlaAlertSchema>;

export const DashboardHomeResponseSchema = z.object({
  kpis: z.object({
    totalStudents: z.number().int().nonnegative(),
    activeEnrolments: z.number().int().nonnegative(),
    sessionsThisMonth: z.number().int().nonnegative(),
    pendingReviewCount: z.number().int().nonnegative(),
    t2PassedCount: z.number().int().nonnegative(),
    overduePaymentsCount: z.number().int().nonnegative(),
  }),
  slaAlerts: z.array(DashboardSlaAlertSchema),
  activeStudents: z.array(
    z.object({
      studentId: z.string().uuid(),
      studentCode: z.string(),
      fullName: z.string(),
      programmeName: z.string(),
      currentBlockCode: z.string().nullable(),
      progressPercent: z.number().int().min(0).max(100),
      status: z.string(),
    }),
  ),
  todaySessions: z.array(
    z.object({
      id: z.string().uuid(),
      studentName: z.string(),
      sessionLabel: z.string(),
      scheduledAt: z.string(),
      hasMeetUrl: z.boolean(),
      status: z.string(),
    }),
  ),
  byProgramme: z.array(
    z.object({
      programmeName: z.string(),
      programmeType: ProgrammeTypeSchema,
      activeCount: z.number().int().nonnegative(),
    }),
  ),
  recentRevisits: z.array(
    z.object({
      id: z.string().uuid(),
      studentId: z.string().uuid(),
      studentName: z.string(),
      action: z.string(),
      reason: z.string().nullable(),
      createdAt: z.string(),
    }),
  ),
  pipelineCounts: z.array(
    z.object({
      status: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  recentActivity: z.array(
    z.object({
      id: z.string().uuid(),
      action: z.string(),
      actorName: z.string().nullable(),
      targetType: z.string().nullable(),
      createdAt: z.string(),
    }),
  ),
});
export type DashboardHomeResponse = z.infer<typeof DashboardHomeResponseSchema>;

// --- Audit Trail ---

export const AuditLogEntryDtoSchema = z.object({
  id: z.string().uuid(),
  actorId: z.string().nullable(),
  actorName: z.string().nullable(),
  actorRole: z.string().nullable(),
  action: z.string(),
  targetType: z.string().nullable(),
  targetId: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()).nullable(),
  createdAt: z.string(),
});
export type AuditLogEntryDto = z.infer<typeof AuditLogEntryDtoSchema>;

export const AuditTrailResponseSchema = z.object({
  items: z.array(AuditLogEntryDtoSchema),
  total: z.number().int().nonnegative(),
});
export type AuditTrailResponse = z.infer<typeof AuditTrailResponseSchema>;

// --- §30D Admin Users & Settings ---

export const AdminUserDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  role: UserRoleSchema,
  twoFactorEnabled: z.boolean(),
  suspended: z.boolean(),
  createdAt: z.string(),
});
export type AdminUserDto = z.infer<typeof AdminUserDtoSchema>;

export const AdminUsersListResponseSchema = z.object({
  users: z.array(AdminUserDtoSchema),
  total: z.number().int().nonnegative(),
});
export type AdminUsersListResponse = z.infer<
  typeof AdminUsersListResponseSchema
>;

export const ProvisionAdminUserRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  role: UserRoleSchema,
});
export type ProvisionAdminUserRequest = z.infer<
  typeof ProvisionAdminUserRequestSchema
>;

export const ProvisionAdminUserResponseSchema = z.object({
  user: AdminUserDtoSchema,
  temporaryPassword: z.string(),
});
export type ProvisionAdminUserResponse = z.infer<
  typeof ProvisionAdminUserResponseSchema
>;

export const UpdateAdminUserRoleRequestSchema = z.object({
  role: UserRoleSchema,
});
export type UpdateAdminUserRoleRequest = z.infer<
  typeof UpdateAdminUserRoleRequestSchema
>;

export const UpdateAdminUserStatusRequestSchema = z.object({
  suspended: z.boolean(),
});
export type UpdateAdminUserStatusRequest = z.infer<
  typeof UpdateAdminUserStatusRequestSchema
>;
