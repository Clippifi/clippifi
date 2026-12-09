CREATE TABLE "admin_audit" (
	"id" text PRIMARY KEY NOT NULL,
	"actor_email" text NOT NULL,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text,
	"batch_id" text,
	"reason" text,
	"before" jsonb,
	"after" jsonb,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_seen" (
	"admin_email" text NOT NULL,
	"page" text NOT NULL,
	"seen_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "waitlist" ADD COLUMN "invited_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "waitlist" ADD COLUMN "invited_by" text;--> statement-breakpoint
ALTER TABLE "waitlist" ADD COLUMN "invite_email_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "waitlist" ADD COLUMN "invite_email_failed_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "admin_audit_target_idx" ON "admin_audit" USING btree ("target_type","target_id","at");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_seen_admin_page_idx" ON "admin_seen" USING btree ("admin_email","page");--> statement-breakpoint
CREATE INDEX "waitlist_status_role_created_idx" ON "waitlist" USING btree ("status","role","created_at","id");--> statement-breakpoint
-- Backfill (admin plan §5): people already let in by hand show as Invited, and those who
-- have signed in show as Joined. Touches only rows still waiting, so it is safe to rerun.
UPDATE "waitlist" SET "status" = 'invited' WHERE "status" = 'waiting' AND lower("email") IN (SELECT lower("email") FROM "beta_allowlist");--> statement-breakpoint
UPDATE "waitlist" SET "status" = 'approved' WHERE "status" = 'invited' AND "invited_at" IS NULL AND lower("email") IN (SELECT lower("email") FROM "user");
