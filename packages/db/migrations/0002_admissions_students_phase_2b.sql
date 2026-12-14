CREATE TABLE "application_status_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL,
	"from_status" text,
	"to_status" text NOT NULL,
	"reason" text,
	"actor_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"programme_id" uuid NOT NULL,
	"programme_type" text NOT NULL,
	"dba_tier" text,
	"status" text DEFAULT 'received' NOT NULL,
	"source" text DEFAULT 'application' NOT NULL,
	"research_topic" text,
	"interview_at" timestamp with time zone,
	"interview_meet_url" text,
	"notes" text,
	"reviewed_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "applications_type_check" CHECK ("applications"."programme_type" in ('phd', 'dba')),
	CONSTRAINT "applications_dba_tier_check" CHECK ("applications"."dba_tier" is null or "applications"."dba_tier" in ('focus', 'comprehensive')),
	CONSTRAINT "applications_status_check" CHECK ("applications"."status" in ('received', 'under_review', 'shortlisted', 'interview_scheduled', 'offer_sent', 'enrolled', 'rejected')),
	CONSTRAINT "applications_source_check" CHECK ("applications"."source" in ('application', 'direct', 'referral', 'import'))
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid,
	"user_id" text,
	"admin_only" boolean DEFAULT false NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"read_at" timestamp with time zone,
	"action_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enrolment_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"instalment_no" integer NOT NULL,
	"amount_due" integer NOT NULL,
	"amount_paid" integer DEFAULT 0 NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"due_date" date NOT NULL,
	"paid_at" timestamp with time zone,
	"status" text DEFAULT 'pending' NOT NULL,
	"payment_mode" text,
	"invoice_no" text,
	"notes" text,
	"recorded_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_records_invoice_no_unique" UNIQUE("invoice_no"),
	CONSTRAINT "payment_records_status_check" CHECK ("payment_records"."status" in ('pending', 'paid', 'overdue', 'waived')),
	CONSTRAINT "payment_records_mode_check" CHECK ("payment_records"."payment_mode" is null or "payment_records"."payment_mode" in ('bank_transfer', 'upi', 'card', 'cash', 'other'))
);
--> statement-breakpoint
ALTER TABLE "enrolments" ADD COLUMN "application_id" uuid;--> statement-breakpoint
ALTER TABLE "application_status_log" ADD CONSTRAINT "application_status_log_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "application_status_log" ADD CONSTRAINT "application_status_log_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_programme_id_programmes_id_fk" FOREIGN KEY ("programme_id") REFERENCES "public"."programmes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_records" ADD CONSTRAINT "payment_records_enrolment_id_enrolments_id_fk" FOREIGN KEY ("enrolment_id") REFERENCES "public"."enrolments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_records" ADD CONSTRAINT "payment_records_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_records" ADD CONSTRAINT "payment_records_recorded_by_user_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "application_status_log_app_created_idx" ON "application_status_log" USING btree ("application_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "applications_email_programme_uniq" ON "applications" USING btree ("email","programme_id");--> statement-breakpoint
CREATE INDEX "applications_status_created_idx" ON "applications" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "notifications_student_created_idx" ON "notifications" USING btree ("student_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_admin_created_idx" ON "notifications" USING btree ("admin_only","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_records_enrolment_instalment_uniq" ON "payment_records" USING btree ("enrolment_id","instalment_no");--> statement-breakpoint
CREATE INDEX "payment_records_student_idx" ON "payment_records" USING btree ("student_id");--> statement-breakpoint
ALTER TABLE "enrolments" ADD CONSTRAINT "enrolments_application_id_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."applications"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "enrolments_application_idx" ON "enrolments" USING btree ("application_id");