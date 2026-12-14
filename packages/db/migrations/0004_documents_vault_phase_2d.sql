CREATE TABLE "achievement_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"icon" text NOT NULL,
	"trigger_event" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "achievement_types_slug_unique" UNIQUE("slug"),
	CONSTRAINT "achievement_types_trigger_check" CHECK ("achievement_types"."trigger_event" in ('programme_enrolled', 'session_completed', 'phase_completed', 'document_uploaded', 'goal_set'))
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"session_id" uuid,
	"storage_key" text NOT NULL,
	"file_name" text NOT NULL,
	"file_type" text NOT NULL,
	"mime_type" text NOT NULL,
	"file_size_bytes" integer NOT NULL,
	"uploaded_by" text,
	"uploaded_by_admin" boolean DEFAULT false NOT NULL,
	"visible_to_student" boolean DEFAULT true NOT NULL,
	"withdrawn_by_student" boolean DEFAULT false NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "documents_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "documents_file_type_check" CHECK ("documents"."file_type" in ('pdf', 'docx', 'pptx', 'xlsx', 'jpg', 'png')),
	CONSTRAINT "documents_file_size_check" CHECK ("documents"."file_size_bytes" > 0)
);
--> statement-breakpoint
CREATE TABLE "scholar_vault_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"document_id" uuid,
	"session_id" uuid,
	"title" text NOT NULL,
	"note_text" text,
	"added_by" text,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	"removed_at" timestamp with time zone,
	"removed_by" text,
	CONSTRAINT "scholar_vault_items_content_check" CHECK ("scholar_vault_items"."document_id" is not null or "scholar_vault_items"."note_text" is not null)
);
--> statement-breakpoint
CREATE TABLE "student_achievements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"achievement_type_id" uuid NOT NULL,
	"awarded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"triggered_by" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "phase_assignments" DROP CONSTRAINT "phase_assignments_status_check";--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_uploaded_by_user_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_deleted_by_user_id_fk" FOREIGN KEY ("deleted_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholar_vault_items" ADD CONSTRAINT "scholar_vault_items_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholar_vault_items" ADD CONSTRAINT "scholar_vault_items_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholar_vault_items" ADD CONSTRAINT "scholar_vault_items_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholar_vault_items" ADD CONSTRAINT "scholar_vault_items_added_by_user_id_fk" FOREIGN KEY ("added_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scholar_vault_items" ADD CONSTRAINT "scholar_vault_items_removed_by_user_id_fk" FOREIGN KEY ("removed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_achievements" ADD CONSTRAINT "student_achievements_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_achievements" ADD CONSTRAINT "student_achievements_achievement_type_id_achievement_types_id_fk" FOREIGN KEY ("achievement_type_id") REFERENCES "public"."achievement_types"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "documents_student_deleted_idx" ON "documents" USING btree ("student_id","deleted_at");--> statement-breakpoint
CREATE INDEX "documents_deleted_at_idx" ON "documents" USING btree ("deleted_at");--> statement-breakpoint
CREATE INDEX "scholar_vault_student_removed_idx" ON "scholar_vault_items" USING btree ("student_id","removed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "student_achievements_student_type_uniq" ON "student_achievements" USING btree ("student_id","achievement_type_id");--> statement-breakpoint
CREATE INDEX "student_achievements_student_awarded_idx" ON "student_achievements" USING btree ("student_id","awarded_at");--> statement-breakpoint
ALTER TABLE "phase_assignments" ADD CONSTRAINT "phase_assignments_status_check" CHECK ("phase_assignments"."status" in ('locked', 'in_progress', 'completed', 'paused'));