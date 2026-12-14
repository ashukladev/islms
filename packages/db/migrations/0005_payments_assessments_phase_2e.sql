CREATE TABLE "assessment_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enrolment_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"threshold" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"score" integer,
	"submission_summary" text,
	"submitted_by" text,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewer_id" text,
	"reviewer_notes" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "assessment_reviews_threshold_check" CHECK ("assessment_reviews"."threshold" in ('t1', 't2')),
	CONSTRAINT "assessment_reviews_status_check" CHECK ("assessment_reviews"."status" in ('pending', 'approved', 'revisions_required', 'rejected')),
	CONSTRAINT "assessment_reviews_score_check" CHECK ("assessment_reviews"."score" is null or ("assessment_reviews"."score" >= 0 and "assessment_reviews"."score" <= 100))
);
--> statement-breakpoint
ALTER TABLE "assessment_reviews" ADD CONSTRAINT "assessment_reviews_enrolment_id_enrolments_id_fk" FOREIGN KEY ("enrolment_id") REFERENCES "public"."enrolments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_reviews" ADD CONSTRAINT "assessment_reviews_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_reviews" ADD CONSTRAINT "assessment_reviews_submitted_by_user_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_reviews" ADD CONSTRAINT "assessment_reviews_reviewer_id_user_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "assessment_reviews_enrolment_threshold_uniq" ON "assessment_reviews" USING btree ("enrolment_id","threshold");--> statement-breakpoint
CREATE INDEX "assessment_reviews_status_idx" ON "assessment_reviews" USING btree ("status","threshold");