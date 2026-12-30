CREATE TABLE "lead_email_otps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"code_hash" text NOT NULL,
	"code_salt" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 5 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"ip_address" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lead_inquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"email_verified_via" text NOT NULL,
	"full_name" text NOT NULL,
	"phone" text NOT NULL,
	"consent_accepted" boolean DEFAULT true NOT NULL,
	"consent_accepted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"phd_journey" text,
	"research_energizer" text,
	"doctoral_pull" text,
	"field_of_interest" text,
	"field_of_interest_other" text,
	"prior_actions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"plan_problem_reaction" text,
	"consistent_effort_driver" text,
	"academic_performance" text,
	"professional_situation" text,
	"funding_plan" text,
	"start_timeline" text,
	"mentoring_fit" text,
	"discovery_call_interest" text,
	"referral_source" text,
	"part2_completed" boolean DEFAULT false NOT NULL,
	"part2_completed_at" timestamp with time zone,
	"sheet_row_number" integer,
	"sheet_sync_status" text DEFAULT 'pending' NOT NULL,
	"sheet_sync_error" text,
	"sheet_synced_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lead_inquiries_verified_via_check" CHECK ("lead_inquiries"."email_verified_via" in ('google', 'otp')),
	CONSTRAINT "lead_inquiries_sheet_sync_status_check" CHECK ("lead_inquiries"."sheet_sync_status" in ('pending', 'synced', 'failed', 'skipped'))
);
--> statement-breakpoint
CREATE INDEX "lead_email_otps_email_created_idx" ON "lead_email_otps" USING btree ("email","created_at");--> statement-breakpoint
CREATE INDEX "lead_inquiries_email_created_idx" ON "lead_inquiries" USING btree ("email","created_at");--> statement-breakpoint
CREATE INDEX "lead_inquiries_sync_status_created_idx" ON "lead_inquiries" USING btree ("sheet_sync_status","created_at");