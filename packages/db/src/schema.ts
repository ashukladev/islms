import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export type UserRole = "student" | "mentor" | "admin";

export const users = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    role: text("role").$type<UserRole>().notNull().default("student"),
    banned: boolean("banned").notNull().default(false),
    banReason: text("ban_reason"),
    banExpires: timestamp("ban_expires", { withTimezone: true }),
    twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "user_role_check",
      sql`${table.role} in ('student', 'mentor', 'admin')`,
    ),
  ],
);

export const sessions = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const accounts = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const verifications = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const twoFactors = pgTable(
  "twoFactor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    verified: boolean("verified").notNull().default(true),
    failedVerificationCount: integer("failed_verification_count")
      .notNull()
      .default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
  },
  (table) => [
    index("two_factor_secret_idx").on(table.secret),
    index("two_factor_user_id_idx").on(table.userId),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id"),
    actorRole: text("actor_role").$type<UserRole | null>(),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    metadata: jsonb("metadata").notNull().default({}),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "audit_actor_role_check",
      sql`${table.actorRole} is null or ${table.actorRole} in ('student', 'mentor', 'admin')`,
    ),
    index("audit_logs_actor_created_idx").on(table.actorId, table.createdAt),
    index("audit_logs_action_created_idx").on(table.action, table.createdAt),
  ],
);

export type ProgrammeType = "phd" | "dba";
export type DbaTier = "focus" | "comprehensive";
export type PhaseCoverageLevel =
  "core" | "basic" | "full" | "foundation" | "comprehensive_only";
export type CohortSeason = "winter" | "spring" | "summer" | "autumn";
export type CohortStatus =
  "open" | "active" | "completing" | "closed" | "archived";
export type StudentSource = "application" | "direct" | "referral" | "import";
export type PaymentPlan = "full" | "50-50" | "3-instalment";
export type EnrolmentStatus =
  | "active"
  | "deferred"
  | "reactivated"
  | "completed"
  | "withdrawn"
  | "suspended"
  | "archived";
export type PhaseAssignmentStatus =
  "locked" | "in_progress" | "completed" | "paused";
export type ApplicationStatus =
  | "received"
  | "under_review"
  | "shortlisted"
  | "interview_scheduled"
  | "offer_sent"
  | "enrolled"
  | "rejected";
export type PaymentStatus = "pending" | "paid" | "overdue" | "waived";
export type PaymentMode = "bank_transfer" | "upi" | "card" | "cash" | "other";
export type NotificationType =
  | "welcome"
  | "offer_sent"
  | "rejection"
  | "session_upcoming"
  | "session_meet_added"
  | "meet_missing"
  | "payment_due"
  | "programme_complete"
  | "phase_reopened"
  | "document_shared"
  | "phase_complete"
  | "admin_manual";
export type SessionStatus = "scheduled" | "completed" | "cancelled" | "no_show";
export type DocumentFileType = "pdf" | "docx" | "pptx" | "xlsx" | "jpg" | "png";
export type AchievementTriggerEvent =
  | "programme_enrolled"
  | "session_completed"
  | "phase_completed"
  | "document_uploaded"
  | "goal_set";
export type AssessmentThreshold = "t1" | "t2";
export type AssessmentStatus =
  "pending" | "approved" | "revisions_required" | "rejected";

export const programmes = pgTable(
  "programmes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    programmeType: text("programme_type").$type<ProgrammeType>().notNull(),
    dbaTier: text("dba_tier").$type<DbaTier | null>(),
    sessionCountMin: integer("session_count_min").notNull(),
    sessionCountMax: integer("session_count_max").notNull(),
    durationMonthsMin: integer("duration_months_min").notNull(),
    durationMonthsMax: integer("duration_months_max").notNull(),
    feeInr: integer("fee_inr").notNull(),
    feeUsd: integer("fee_usd"),
    summary: text("summary").notNull(),
    deliverablesSummary: text("deliverables_summary").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "programmes_type_check",
      sql`${table.programmeType} in ('phd', 'dba')`,
    ),
    check(
      "programmes_dba_tier_check",
      sql`${table.dbaTier} is null or ${table.dbaTier} in ('focus', 'comprehensive')`,
    ),
    index("programmes_type_sort_idx").on(table.programmeType, table.sortOrder),
  ],
);

export const phases = pgTable(
  "phases",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    programmeId: uuid("programme_id")
      .notNull()
      .references(() => programmes.id, { onDelete: "cascade" }),
    programmeType: text("programme_type").$type<ProgrammeType>().notNull(),
    phaseNo: integer("phase_no").notNull(),
    blockCode: varchar("block_code", { length: 10 }).notNull(),
    label: text("label").notNull(),
    coverageLevel: text("coverage_level")
      .$type<PhaseCoverageLevel>()
      .notNull()
      .default("core"),
    sessionCountMin: integer("session_count_min").notNull(),
    sessionCountMax: integer("session_count_max").notNull(),
    description: text("description").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("phases_type_check", sql`${table.programmeType} in ('phd', 'dba')`),
    check(
      "phases_coverage_check",
      sql`${table.coverageLevel} in ('core', 'basic', 'full', 'foundation', 'comprehensive_only')`,
    ),
    uniqueIndex("phases_programme_block_uniq").on(
      table.programmeId,
      table.blockCode,
    ),
    uniqueIndex("phases_programme_no_uniq").on(
      table.programmeId,
      table.phaseNo,
    ),
  ],
);

export const cohorts = pgTable(
  "cohorts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    season: text("season").$type<CohortSeason>().notNull(),
    year: integer("year").notNull(),
    programmeId: uuid("programme_id").references(() => programmes.id, {
      onDelete: "set null",
    }),
    startsAt: date("starts_at").notNull(),
    endsAt: date("ends_at").notNull(),
    capacity: integer("capacity"),
    status: text("status").$type<CohortStatus>().notNull().default("open"),
    defaultMentorId: text("default_mentor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "cohorts_season_check",
      sql`${table.season} in ('winter', 'spring', 'summer', 'autumn')`,
    ),
    check(
      "cohorts_status_check",
      sql`${table.status} in ('open', 'active', 'completing', 'closed', 'archived')`,
    ),
    uniqueIndex("cohorts_season_year_prog_uniq")
      .on(table.season, table.year, table.programmeId)
      .where(sql`${table.programmeId} is not null`),
    uniqueIndex("cohorts_season_year_mixed_uniq")
      .on(table.season, table.year)
      .where(sql`${table.programmeId} is null`),
    index("cohorts_status_year_idx").on(table.status, table.year),
  ],
);

export const students = pgTable(
  "students",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentCode: text("student_code").notNull().unique(),
    userId: text("user_id")
      .unique()
      .references(() => users.id, { onDelete: "set null" }),
    fullName: text("full_name").notNull(),
    email: text("email").notNull().unique(),
    phone: text("phone"),
    source: text("source").$type<StudentSource>().notNull().default("direct"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "students_source_check",
      sql`${table.source} in ('application', 'direct', 'referral', 'import')`,
    ),
  ],
);

export const enrolments = pgTable(
  "enrolments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    programmeId: uuid("programme_id")
      .notNull()
      .references(() => programmes.id, { onDelete: "restrict" }),
    cohortId: uuid("cohort_id").references(() => cohorts.id, {
      onDelete: "set null",
    }),
    applicationId: uuid("application_id").references(() => applications.id, {
      onDelete: "set null",
    }),
    programmeType: text("programme_type").$type<ProgrammeType>().notNull(),
    dbaTier: text("dba_tier").$type<DbaTier | null>(),
    mentorId: text("mentor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    paymentPlan: text("payment_plan")
      .$type<PaymentPlan>()
      .notNull()
      .default("full"),
    status: text("status").$type<EnrolmentStatus>().notNull().default("active"),
    enrolledAt: timestamp("enrolled_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "enrolments_type_check",
      sql`${table.programmeType} in ('phd', 'dba')`,
    ),
    check(
      "enrolments_dba_tier_check",
      sql`${table.dbaTier} is null or ${table.dbaTier} in ('focus', 'comprehensive')`,
    ),
    check(
      "enrolments_payment_plan_check",
      sql`${table.paymentPlan} in ('full', '50-50', '3-instalment')`,
    ),
    check(
      "enrolments_status_check",
      sql`${table.status} in ('active', 'deferred', 'reactivated', 'completed', 'withdrawn', 'suspended', 'archived')`,
    ),
    index("enrolments_cohort_idx").on(table.cohortId),
    index("enrolments_application_idx").on(table.applicationId),
    index("enrolments_mentor_idx").on(table.mentorId),
    index("enrolments_student_idx").on(table.studentId),
  ],
);

export const phaseAssignments = pgTable(
  "phase_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrolmentId: uuid("enrolment_id")
      .notNull()
      .references(() => enrolments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    phaseId: uuid("phase_id")
      .notNull()
      .references(() => phases.id, { onDelete: "restrict" }),
    status: text("status")
      .$type<PhaseAssignmentStatus>()
      .notNull()
      .default("locked"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    resumedBy: text("resumed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    resumedAt: timestamp("resumed_at", { withTimezone: true }),
    resumeReason: text("resume_reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "phase_assignments_status_check",
      sql`${table.status} in ('locked', 'in_progress', 'completed', 'paused')`,
    ),
    uniqueIndex("phase_assignments_enrolment_phase_uniq").on(
      table.enrolmentId,
      table.phaseId,
    ),
    index("phase_assignments_student_idx").on(table.studentId),
  ],
);

export const phaseAuditLog = pgTable(
  "phase_audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    phaseAssignmentId: uuid("phase_assignment_id")
      .notNull()
      .references(() => phaseAssignments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    fromStatus: text("from_status"),
    toStatus: text("to_status"),
    reason: text("reason"),
    actorId: text("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("phase_audit_log_student_created_idx").on(
      table.studentId,
      table.createdAt,
    ),
  ],
);

export const enrolmentEvents = pgTable(
  "enrolment_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrolmentId: uuid("enrolment_id")
      .notNull()
      .references(() => enrolments.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    payload: jsonb("payload").notNull().default({}),
    actorId: text("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("enrolment_events_enrolment_created_idx").on(
      table.enrolmentId,
      table.createdAt,
    ),
  ],
);

export const dimsResponses = pgTable(
  "dims_responses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrolmentId: uuid("enrolment_id")
      .notNull()
      .references(() => enrolments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    designScore: integer("design_score").notNull(),
    inquiryScore: integer("inquiry_score").notNull(),
    methodologyScore: integer("methodology_score").notNull(),
    scholarlyWritingScore: integer("scholarly_writing_score").notNull(),
    synthesisScore: integer("synthesis_score").notNull(),
    notes: text("notes"),
    assessedBy: text("assessed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    assessedAt: timestamp("assessed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("dims_responses_enrolment_idx").on(table.enrolmentId),
    index("dims_responses_student_idx").on(table.studentId),
  ],
);

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    programmeId: uuid("programme_id")
      .notNull()
      .references(() => programmes.id, { onDelete: "restrict" }),
    programmeType: text("programme_type").$type<ProgrammeType>().notNull(),
    dbaTier: text("dba_tier").$type<DbaTier | null>(),
    status: text("status")
      .$type<ApplicationStatus>()
      .notNull()
      .default("received"),
    source: text("source")
      .$type<StudentSource>()
      .notNull()
      .default("application"),
    researchTopic: text("research_topic"),
    interviewAt: timestamp("interview_at", { withTimezone: true }),
    interviewMeetUrl: text("interview_meet_url"),
    notes: text("notes"),
    reviewedBy: text("reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "applications_type_check",
      sql`${table.programmeType} in ('phd', 'dba')`,
    ),
    check(
      "applications_dba_tier_check",
      sql`${table.dbaTier} is null or ${table.dbaTier} in ('focus', 'comprehensive')`,
    ),
    check(
      "applications_status_check",
      sql`${table.status} in ('received', 'under_review', 'shortlisted', 'interview_scheduled', 'offer_sent', 'enrolled', 'rejected')`,
    ),
    check(
      "applications_source_check",
      sql`${table.source} in ('application', 'direct', 'referral', 'import')`,
    ),
    uniqueIndex("applications_email_programme_uniq").on(
      table.email,
      table.programmeId,
    ),
    index("applications_status_created_idx").on(table.status, table.createdAt),
  ],
);

export const applicationStatusLog = pgTable(
  "application_status_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    fromStatus: text("from_status").$type<ApplicationStatus | null>(),
    toStatus: text("to_status").$type<ApplicationStatus>().notNull(),
    reason: text("reason"),
    actorId: text("actor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("application_status_log_app_created_idx").on(
      table.applicationId,
      table.createdAt,
    ),
  ],
);

export const paymentRecords = pgTable(
  "payment_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrolmentId: uuid("enrolment_id")
      .notNull()
      .references(() => enrolments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    instalmentNo: integer("instalment_no").notNull(),
    amountDue: integer("amount_due").notNull(),
    amountPaid: integer("amount_paid").notNull().default(0),
    currency: text("currency").notNull().default("INR"),
    dueDate: date("due_date").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    status: text("status").$type<PaymentStatus>().notNull().default("pending"),
    paymentMode: text("payment_mode").$type<PaymentMode | null>(),
    invoiceNo: text("invoice_no").unique(),
    notes: text("notes"),
    recordedBy: text("recorded_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "payment_records_status_check",
      sql`${table.status} in ('pending', 'paid', 'overdue', 'waived')`,
    ),
    check(
      "payment_records_mode_check",
      sql`${table.paymentMode} is null or ${table.paymentMode} in ('bank_transfer', 'upi', 'card', 'cash', 'other')`,
    ),
    uniqueIndex("payment_records_enrolment_instalment_uniq").on(
      table.enrolmentId,
      table.instalmentNo,
    ),
    index("payment_records_student_idx").on(table.studentId),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id").references(() => students.id, {
      onDelete: "cascade",
    }),
    userId: text("user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    adminOnly: boolean("admin_only").notNull().default(false),
    type: text("type").$type<NotificationType>().notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    actionUrl: text("action_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("notifications_student_created_idx").on(
      table.studentId,
      table.createdAt,
    ),
    index("notifications_admin_created_idx").on(
      table.adminOnly,
      table.createdAt,
    ),
  ],
);

export const mentoringSessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    enrolmentId: uuid("enrolment_id")
      .notNull()
      .references(() => enrolments.id, { onDelete: "cascade" }),
    phaseId: uuid("phase_id")
      .notNull()
      .references(() => phases.id, { onDelete: "restrict" }),
    mentorId: text("mentor_id").references(() => users.id, {
      onDelete: "set null",
    }),
    sessionNo: integer("session_no").notNull(),
    sessionType: text("session_type").notNull(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    durationMins: integer("duration_mins").notNull().default(60),
    meetUrl: text("meet_url"),
    meetAddedAt: timestamp("meet_added_at", { withTimezone: true }),
    meetAddedBy: text("meet_added_by").references(() => users.id, {
      onDelete: "set null",
    }),
    status: text("status")
      .$type<SessionStatus>()
      .notNull()
      .default("scheduled"),
    notified24h: boolean("notified_24h").notNull().default(false),
    cancelledReason: text("cancelled_reason"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "sessions_status_check",
      sql`${table.status} in ('scheduled', 'completed', 'cancelled', 'no_show')`,
    ),
    check("sessions_duration_check", sql`${table.durationMins} > 0`),
    uniqueIndex("sessions_enrolment_session_no_uniq").on(
      table.enrolmentId,
      table.sessionNo,
    ),
    index("sessions_student_scheduled_idx").on(
      table.studentId,
      table.scheduledAt,
    ),
    index("sessions_mentor_scheduled_idx").on(
      table.mentorId,
      table.scheduledAt,
    ),
    index("sessions_status_scheduled_idx").on(table.status, table.scheduledAt),
  ],
);

export const sessionNotes = pgTable("session_notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionId: uuid("session_id")
    .notNull()
    .unique()
    .references(() => mentoringSessions.id, { onDelete: "cascade" }),
  studentFeedback: text("student_feedback"),
  internalNotes: text("internal_notes"),
  createdBy: text("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  updatedBy: text("updated_by").references(() => users.id, {
    onDelete: "set null",
  }),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessionNotesLog = pgTable(
  "session_notes_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionNoteId: uuid("session_note_id")
      .notNull()
      .references(() => sessionNotes.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => mentoringSessions.id, { onDelete: "cascade" }),
    studentFeedback: text("student_feedback"),
    internalNotes: text("internal_notes"),
    version: integer("version").notNull(),
    editedBy: text("edited_by").references(() => users.id, {
      onDelete: "set null",
    }),
    editedAt: timestamp("edited_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("session_notes_log_session_version_idx").on(
      table.sessionId,
      table.version,
    ),
  ],
);

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id").references(() => mentoringSessions.id, {
      onDelete: "set null",
    }),
    storageKey: text("storage_key").notNull().unique(),
    fileName: text("file_name").notNull(),
    fileType: text("file_type").$type<DocumentFileType>().notNull(),
    mimeType: text("mime_type").notNull(),
    fileSizeBytes: integer("file_size_bytes").notNull(),
    uploadedBy: text("uploaded_by").references(() => users.id, {
      onDelete: "set null",
    }),
    uploadedByAdmin: boolean("uploaded_by_admin").notNull().default(false),
    visibleToStudent: boolean("visible_to_student").notNull().default(true),
    withdrawnByStudent: boolean("withdrawn_by_student")
      .notNull()
      .default(false),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    deletedBy: text("deleted_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "documents_file_type_check",
      sql`${table.fileType} in ('pdf', 'docx', 'pptx', 'xlsx', 'jpg', 'png')`,
    ),
    check("documents_file_size_check", sql`${table.fileSizeBytes} > 0`),
    index("documents_student_deleted_idx").on(table.studentId, table.deletedAt),
    index("documents_deleted_at_idx").on(table.deletedAt),
  ],
);

export const achievementTypes = pgTable(
  "achievement_types",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    icon: text("icon").notNull(),
    triggerEvent: text("trigger_event")
      .$type<AchievementTriggerEvent>()
      .notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "achievement_types_trigger_check",
      sql`${table.triggerEvent} in ('programme_enrolled', 'session_completed', 'phase_completed', 'document_uploaded', 'goal_set')`,
    ),
  ],
);

export const studentAchievements = pgTable(
  "student_achievements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    achievementTypeId: uuid("achievement_type_id")
      .notNull()
      .references(() => achievementTypes.id, { onDelete: "cascade" }),
    awardedAt: timestamp("awarded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    triggeredBy: text("triggered_by").notNull(),
  },
  (table) => [
    uniqueIndex("student_achievements_student_type_uniq").on(
      table.studentId,
      table.achievementTypeId,
    ),
    index("student_achievements_student_awarded_idx").on(
      table.studentId,
      table.awardedAt,
    ),
  ],
);

export const scholarVaultItems = pgTable(
  "scholar_vault_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    documentId: uuid("document_id").references(() => documents.id, {
      onDelete: "set null",
    }),
    sessionId: uuid("session_id").references(() => mentoringSessions.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    noteText: text("note_text"),
    addedBy: text("added_by").references(() => users.id, {
      onDelete: "set null",
    }),
    addedAt: timestamp("added_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    removedAt: timestamp("removed_at", { withTimezone: true }),
    removedBy: text("removed_by").references(() => users.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    check(
      "scholar_vault_items_content_check",
      sql`${table.documentId} is not null or ${table.noteText} is not null`,
    ),
    index("scholar_vault_student_removed_idx").on(
      table.studentId,
      table.removedAt,
    ),
  ],
);

export const assessmentReviews = pgTable(
  "assessment_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enrolmentId: uuid("enrolment_id")
      .notNull()
      .references(() => enrolments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    threshold: text("threshold").$type<AssessmentThreshold>().notNull(),
    status: text("status")
      .$type<AssessmentStatus>()
      .notNull()
      .default("pending"),
    score: integer("score"),
    submissionSummary: text("submission_summary"),
    submittedBy: text("submitted_by").references(() => users.id, {
      onDelete: "set null",
    }),
    submittedAt: timestamp("submitted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    reviewerId: text("reviewer_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewerNotes: text("reviewer_notes"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "assessment_reviews_threshold_check",
      sql`${table.threshold} in ('t1', 't2')`,
    ),
    check(
      "assessment_reviews_status_check",
      sql`${table.status} in ('pending', 'approved', 'revisions_required', 'rejected')`,
    ),
    check(
      "assessment_reviews_score_check",
      sql`${table.score} is null or (${table.score} >= 0 and ${table.score} <= 100)`,
    ),
    uniqueIndex("assessment_reviews_enrolment_threshold_uniq").on(
      table.enrolmentId,
      table.threshold,
    ),
    index("assessment_reviews_status_idx").on(table.status, table.threshold),
  ],
);

export type LeadEmailVerifiedVia = "google" | "otp";
export type LeadSheetSyncStatus = "pending" | "synced" | "failed" | "skipped";

export const leadEmailOtps = pgTable(
  "lead_email_otps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    codeHash: text("code_hash").notNull(),
    codeSalt: text("code_salt").notNull(),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("lead_email_otps_email_created_idx").on(table.email, table.createdAt),
  ],
);

export const leadInquiries = pgTable(
  "lead_inquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    emailVerifiedVia: text("email_verified_via")
      .$type<LeadEmailVerifiedVia>()
      .notNull(),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    consentAccepted: boolean("consent_accepted").notNull().default(true),
    consentAcceptedAt: timestamp("consent_accepted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    phdJourney: text("phd_journey"),
    researchEnergizer: text("research_energizer"),
    doctoralPull: text("doctoral_pull"),
    fieldOfInterest: text("field_of_interest"),
    fieldOfInterestOther: text("field_of_interest_other"),
    priorActions: jsonb("prior_actions")
      .$type<string[]>()
      .notNull()
      .default([]),
    planProblemReaction: text("plan_problem_reaction"),
    consistentEffortDriver: text("consistent_effort_driver"),
    academicPerformance: text("academic_performance"),
    professionalSituation: text("professional_situation"),
    fundingPlan: text("funding_plan"),
    startTimeline: text("start_timeline"),
    mentoringFit: text("mentoring_fit"),
    discoveryCallInterest: text("discovery_call_interest"),
    referralSource: text("referral_source"),
    part2Completed: boolean("part2_completed").notNull().default(false),
    part2CompletedAt: timestamp("part2_completed_at", { withTimezone: true }),
    sheetRowNumber: integer("sheet_row_number"),
    sheetSyncStatus: text("sheet_sync_status")
      .$type<LeadSheetSyncStatus>()
      .notNull()
      .default("pending"),
    sheetSyncError: text("sheet_sync_error"),
    sheetSyncedAt: timestamp("sheet_synced_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "lead_inquiries_verified_via_check",
      sql`${table.emailVerifiedVia} in ('google', 'otp')`,
    ),
    check(
      "lead_inquiries_sheet_sync_status_check",
      sql`${table.sheetSyncStatus} in ('pending', 'synced', 'failed', 'skipped')`,
    ),
    index("lead_inquiries_email_created_idx").on(table.email, table.createdAt),
    index("lead_inquiries_sync_status_created_idx").on(
      table.sheetSyncStatus,
      table.createdAt,
    ),
  ],
);
