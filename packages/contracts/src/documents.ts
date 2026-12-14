import { z } from "zod";
import { PhaseAssignmentDtoSchema } from "./students.js";

export const DocumentFileTypeSchema = z.enum([
  "pdf",
  "docx",
  "pptx",
  "xlsx",
  "jpg",
  "png",
]);
export type DocumentFileType = z.infer<typeof DocumentFileTypeSchema>;

export const DOCUMENT_SIZE_LIMITS = {
  docMaxBytes: 10 * 1024 * 1024,
  overallMaxBytes: 25 * 1024 * 1024,
} as const;

export const UploadDocumentMetadataSchema = z.object({
  studentId: z.string().uuid(),
  sessionId: z.string().uuid().nullable().optional(),
  visibleToStudent: z.boolean().default(true),
});
export type UploadDocumentMetadata = z.infer<
  typeof UploadDocumentMetadataSchema
>;

export const UpdateDocumentVisibilitySchema = z.object({
  visibleToStudent: z.boolean(),
});
export type UpdateDocumentVisibility = z.infer<
  typeof UpdateDocumentVisibilitySchema
>;

export const DocumentDtoSchema = z.object({
  id: z.string().uuid(),
  studentId: z.string().uuid(),
  studentName: z.string(),
  studentCode: z.string(),
  sessionId: z.string().uuid().nullable(),
  fileName: z.string(),
  fileType: DocumentFileTypeSchema,
  mimeType: z.string(),
  fileSizeBytes: z.number().int().positive(),
  uploadedBy: z.string().nullable(),
  uploadedByName: z.string().nullable(),
  uploadedByAdmin: z.boolean(),
  visibleToStudent: z.boolean(),
  withdrawnByStudent: z.boolean(),
  deletedAt: z.string().nullable(),
  deletedBy: z.string().nullable(),
  deletedByName: z.string().nullable(),
  expiresAt: z.string().nullable(),
  daysRemaining: z.number().int().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type DocumentDto = z.infer<typeof DocumentDtoSchema>;

export const DocumentsListResponseSchema = z.object({
  documents: z.array(DocumentDtoSchema),
  total: z.number().int().nonnegative(),
});
export type DocumentsListResponse = z.infer<typeof DocumentsListResponseSchema>;

export const PhaseActionTypeSchema = z.enum(["resume", "revisit"]);
export type PhaseActionType = z.infer<typeof PhaseActionTypeSchema>;

export const PhaseResumeRevisitRequestSchema = z.object({
  action: PhaseActionTypeSchema,
  targetPhaseId: z.string().uuid(),
  reason: z
    .string()
    .trim()
    .min(10, "Reason must be at least 10 characters")
    .max(1000),
});
export type PhaseResumeRevisitRequest = z.infer<
  typeof PhaseResumeRevisitRequestSchema
>;

export const PhaseAuditLogDtoSchema = z.object({
  id: z.string().uuid(),
  phaseAssignmentId: z.string().uuid(),
  studentId: z.string().uuid(),
  action: z.string(),
  fromStatus: z.string().nullable(),
  toStatus: z.string().nullable(),
  reason: z.string().nullable(),
  actorId: z.string().nullable(),
  actorName: z.string().nullable(),
  createdAt: z.string(),
});
export type PhaseAuditLogDto = z.infer<typeof PhaseAuditLogDtoSchema>;

export const PhaseManagementResponseSchema = z.object({
  enrolmentId: z.string().uuid(),
  studentId: z.string().uuid(),
  assignments: z.array(PhaseAssignmentDtoSchema),
  auditLog: z.array(PhaseAuditLogDtoSchema),
});
export type PhaseManagementResponse = z.infer<
  typeof PhaseManagementResponseSchema
>;

export const AchievementTriggerEventSchema = z.enum([
  "programme_enrolled",
  "session_completed",
  "phase_completed",
  "document_uploaded",
  "goal_set",
]);
export type AchievementTriggerEvent = z.infer<
  typeof AchievementTriggerEventSchema
>;

export const AchievementTypeDtoSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  icon: z.string(),
  triggerEvent: AchievementTriggerEventSchema,
  sortOrder: z.number().int(),
});
export type AchievementTypeDto = z.infer<typeof AchievementTypeDtoSchema>;

export const StudentAchievementDtoSchema = z.object({
  id: z.string().uuid(),
  studentId: z.string().uuid(),
  studentName: z.string(),
  studentCode: z.string(),
  achievementTypeId: z.string().uuid(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  icon: z.string(),
  triggerEvent: AchievementTriggerEventSchema,
  awardedAt: z.string(),
  triggeredBy: z.string(),
});
export type StudentAchievementDto = z.infer<typeof StudentAchievementDtoSchema>;

export const AchievementsOverviewResponseSchema = z.object({
  achievementTypes: z.array(AchievementTypeDtoSchema),
  awarded: z.array(StudentAchievementDtoSchema),
});
export type AchievementsOverviewResponse = z.infer<
  typeof AchievementsOverviewResponseSchema
>;

export const ScholarVaultItemDtoSchema = z.object({
  id: z.string().uuid(),
  studentId: z.string().uuid(),
  studentName: z.string(),
  studentCode: z.string(),
  documentId: z.string().uuid().nullable(),
  documentFileName: z.string().nullable(),
  sessionId: z.string().uuid().nullable(),
  title: z.string(),
  noteText: z.string().nullable(),
  addedBy: z.string().nullable(),
  addedByName: z.string().nullable(),
  addedAt: z.string(),
  removedAt: z.string().nullable(),
});
export type ScholarVaultItemDto = z.infer<typeof ScholarVaultItemDtoSchema>;

export const CreateScholarVaultItemRequestSchema = z
  .object({
    studentId: z.string().uuid(),
    documentId: z.string().uuid().nullable().optional(),
    sessionId: z.string().uuid().nullable().optional(),
    title: z.string().trim().min(2).max(200),
    noteText: z.string().trim().max(5000).nullable().optional(),
  })
  .refine(
    (value) =>
      Boolean(value.documentId) ||
      Boolean(value.noteText && value.noteText.length > 0),
    {
      message: "Either a document or note text is required for Scholar Vault",
    },
  );
export type CreateScholarVaultItemRequest = z.infer<
  typeof CreateScholarVaultItemRequestSchema
>;

export const ScholarVaultListResponseSchema = z.object({
  items: z.array(ScholarVaultItemDtoSchema),
  total: z.number().int().nonnegative(),
});
export type ScholarVaultListResponse = z.infer<
  typeof ScholarVaultListResponseSchema
>;
