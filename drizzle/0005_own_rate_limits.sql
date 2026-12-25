CREATE TABLE "app_rate_limit" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "app_rate_limit_expires_idx" ON "app_rate_limit" USING btree ("expires_at");--> statement-breakpoint
-- People already removed went back to "waiting", where Invite next could pick them again.
-- Touches only rows still waiting whose latest admin action was a revoke, so it is safe to rerun.
UPDATE "waitlist" SET "status" = 'removed' WHERE "status" = 'waiting' AND (SELECT "action" FROM "admin_audit" WHERE "target_type" = 'waitlist' AND "target_id" = "waitlist"."id" ORDER BY "at" DESC LIMIT 1) = 'revoke';
