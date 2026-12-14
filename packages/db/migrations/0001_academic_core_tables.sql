CREATE TABLE "cohorts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"season" text NOT NULL,
	"year" integer NOT NULL,
	"programme_id" uuid,
	"starts_at" date NOT NULL,
	"ends_at" date NOT NULL,
	"capacity" integer,
	"status" text DEFAULT 'open' NOT NULL,
	"default_mentor_id" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cohorts_season_check" CHECK ("cohorts"."season" in ('winter', 'spring', 'summer', 'autumn')),
	CONSTRAINT "cohorts_status_check" CHECK ("cohorts"."status" in ('open', 'active', 'completing', 'closed', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "dims_responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enrolment_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"design_score" integer NOT NULL,
	"inquiry_score" integer NOT NULL,
	"methodology_score" integer NOT NULL,
	"scholarly_writing_score" integer NOT NULL,
	"synthesis_score" integer NOT NULL,
	"notes" text,
	"assessed_by" text,
	"assessed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enrolment_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enrolment_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"actor_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enrolments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"programme_id" uuid NOT NULL,
	"cohort_id" uuid,
	"programme_type" text NOT NULL,
	"dba_tier" text,
	"mentor_id" text,
	"payment_plan" text DEFAULT 'full' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"enrolled_at" timestamp with time zone DEFAULT now() NOT NULL,
	"withdrawn_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enrolments_type_check" CHECK ("enrolments"."programme_type" in ('phd', 'dba')),
	CONSTRAINT "enrolments_dba_tier_check" CHECK ("enrolments"."dba_tier" is null or "enrolments"."dba_tier" in ('focus', 'comprehensive')),
	CONSTRAINT "enrolments_payment_plan_check" CHECK ("enrolments"."payment_plan" in ('full', '50-50', '3-instalment')),
	CONSTRAINT "enrolments_status_check" CHECK ("enrolments"."status" in ('active', 'deferred', 'reactivated', 'completed', 'withdrawn', 'suspended', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "phase_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enrolment_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"phase_id" uuid NOT NULL,
	"status" text DEFAULT 'locked' NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"resumed_by" text,
	"resumed_at" timestamp with time zone,
	"resume_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "phase_assignments_status_check" CHECK ("phase_assignments"."status" in ('locked', 'in_progress', 'completed'))
);
--> statement-breakpoint
CREATE TABLE "phase_audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phase_assignment_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"action" text NOT NULL,
	"from_status" text,
	"to_status" text,
	"reason" text,
	"actor_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "phases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"programme_id" uuid NOT NULL,
	"programme_type" text NOT NULL,
	"phase_no" integer NOT NULL,
	"block_code" varchar(10) NOT NULL,
	"label" text NOT NULL,
	"coverage_level" text DEFAULT 'core' NOT NULL,
	"session_count_min" integer NOT NULL,
	"session_count_max" integer NOT NULL,
	"description" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "phases_type_check" CHECK ("phases"."programme_type" in ('phd', 'dba')),
	CONSTRAINT "phases_coverage_check" CHECK ("phases"."coverage_level" in ('core', 'basic', 'full', 'foundation', 'comprehensive_only'))
);
--> statement-breakpoint
CREATE TABLE "programmes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"programme_type" text NOT NULL,
	"dba_tier" text,
	"session_count_min" integer NOT NULL,
	"session_count_max" integer NOT NULL,
	"duration_months_min" integer NOT NULL,
	"duration_months_max" integer NOT NULL,
	"fee_inr" integer NOT NULL,
	"fee_usd" integer,
	"summary" text NOT NULL,
	"deliverables_summary" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "programmes_slug_unique" UNIQUE("slug"),
	CONSTRAINT "programmes_type_check" CHECK ("programmes"."programme_type" in ('phd', 'dba')),
	CONSTRAINT "programmes_dba_tier_check" CHECK ("programmes"."dba_tier" is null or "programmes"."dba_tier" in ('focus', 'comprehensive'))
);
--> statement-breakpoint
CREATE TABLE "students" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_code" text NOT NULL,
	"user_id" text,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"source" text DEFAULT 'direct' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "students_student_code_unique" UNIQUE("student_code"),
	CONSTRAINT "students_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "students_email_unique" UNIQUE("email"),
	CONSTRAINT "students_source_check" CHECK ("students"."source" in ('application', 'direct', 'referral', 'import'))
);
--> statement-breakpoint
ALTER TABLE "cohorts" ADD CONSTRAINT "cohorts_programme_id_programmes_id_fk" FOREIGN KEY ("programme_id") REFERENCES "public"."programmes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cohorts" ADD CONSTRAINT "cohorts_default_mentor_id_user_id_fk" FOREIGN KEY ("default_mentor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cohorts" ADD CONSTRAINT "cohorts_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dims_responses" ADD CONSTRAINT "dims_responses_enrolment_id_enrolments_id_fk" FOREIGN KEY ("enrolment_id") REFERENCES "public"."enrolments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dims_responses" ADD CONSTRAINT "dims_responses_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dims_responses" ADD CONSTRAINT "dims_responses_assessed_by_user_id_fk" FOREIGN KEY ("assessed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrolment_events" ADD CONSTRAINT "enrolment_events_enrolment_id_enrolments_id_fk" FOREIGN KEY ("enrolment_id") REFERENCES "public"."enrolments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrolment_events" ADD CONSTRAINT "enrolment_events_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrolments" ADD CONSTRAINT "enrolments_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrolments" ADD CONSTRAINT "enrolments_programme_id_programmes_id_fk" FOREIGN KEY ("programme_id") REFERENCES "public"."programmes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrolments" ADD CONSTRAINT "enrolments_cohort_id_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "public"."cohorts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrolments" ADD CONSTRAINT "enrolments_mentor_id_user_id_fk" FOREIGN KEY ("mentor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_assignments" ADD CONSTRAINT "phase_assignments_enrolment_id_enrolments_id_fk" FOREIGN KEY ("enrolment_id") REFERENCES "public"."enrolments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_assignments" ADD CONSTRAINT "phase_assignments_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_assignments" ADD CONSTRAINT "phase_assignments_phase_id_phases_id_fk" FOREIGN KEY ("phase_id") REFERENCES "public"."phases"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_assignments" ADD CONSTRAINT "phase_assignments_resumed_by_user_id_fk" FOREIGN KEY ("resumed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_audit_log" ADD CONSTRAINT "phase_audit_log_phase_assignment_id_phase_assignments_id_fk" FOREIGN KEY ("phase_assignment_id") REFERENCES "public"."phase_assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_audit_log" ADD CONSTRAINT "phase_audit_log_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phase_audit_log" ADD CONSTRAINT "phase_audit_log_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "phases" ADD CONSTRAINT "phases_programme_id_programmes_id_fk" FOREIGN KEY ("programme_id") REFERENCES "public"."programmes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "students" ADD CONSTRAINT "students_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cohorts_season_year_prog_uniq" ON "cohorts" USING btree ("season","year","programme_id") WHERE "cohorts"."programme_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "cohorts_season_year_mixed_uniq" ON "cohorts" USING btree ("season","year") WHERE "cohorts"."programme_id" is null;--> statement-breakpoint
CREATE INDEX "cohorts_status_year_idx" ON "cohorts" USING btree ("status","year");--> statement-breakpoint
CREATE INDEX "dims_responses_enrolment_idx" ON "dims_responses" USING btree ("enrolment_id");--> statement-breakpoint
CREATE INDEX "dims_responses_student_idx" ON "dims_responses" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "enrolment_events_enrolment_created_idx" ON "enrolment_events" USING btree ("enrolment_id","created_at");--> statement-breakpoint
CREATE INDEX "enrolments_cohort_idx" ON "enrolments" USING btree ("cohort_id");--> statement-breakpoint
CREATE INDEX "enrolments_mentor_idx" ON "enrolments" USING btree ("mentor_id");--> statement-breakpoint
CREATE INDEX "enrolments_student_idx" ON "enrolments" USING btree ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "phase_assignments_enrolment_phase_uniq" ON "phase_assignments" USING btree ("enrolment_id","phase_id");--> statement-breakpoint
CREATE INDEX "phase_assignments_student_idx" ON "phase_assignments" USING btree ("student_id");--> statement-breakpoint
CREATE INDEX "phase_audit_log_student_created_idx" ON "phase_audit_log" USING btree ("student_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "phases_programme_block_uniq" ON "phases" USING btree ("programme_id","block_code");--> statement-breakpoint
CREATE UNIQUE INDEX "phases_programme_no_uniq" ON "phases" USING btree ("programme_id","phase_no");--> statement-breakpoint
CREATE INDEX "programmes_type_sort_idx" ON "programmes" USING btree ("programme_type","sort_order");