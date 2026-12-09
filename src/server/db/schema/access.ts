import { index, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

// Private beta (src/server/access.ts). Emails are stored lowercase.

// People who asked to join. status: waiting → invited → approved.
export const waitlist = pgTable("waitlist", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  // "creator" or "brand": who to invite first.
  role: text("role").notNull().default("creator"),
  status: text("status").notNull().default("waiting"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // Set by the admin Invite (docs: admin plan §6b). An invite with no sent or failed time
  // 5 minutes later never reached the email step, so it offers Resend too.
  invitedAt: timestamp("invited_at", { withTimezone: true }),
  invitedBy: text("invited_by"),
  inviteEmailSentAt: timestamp("invite_email_sent_at", { withTimezone: true }),
  inviteEmailFailedAt: timestamp("invite_email_failed_at", { withTimezone: true }),
}, (t) => [index("waitlist_status_role_created_idx").on(t.status, t.role, t.createdAt, t.id)]);

// Emails allowed in while PRIVATE_BETA is on. Kept apart from the user table so someone
// can be approved before they ever sign up. Entries are added by the admin Invite (and by
// hand in the database console when needed), never in code: the repository is public.
export const betaAllowlist = pgTable("beta_allowlist", {
  email: text("email").primaryKey(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Every admin action: who did what to whom, and why. Bulk actions write one row per person
// sharing a batch id. target_id is the waitlist id; the email lives in `after`.
export const adminAudit = pgTable(
  "admin_audit",
  {
    id: text("id").primaryKey(),
    actorEmail: text("actor_email").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    batchId: text("batch_id"),
    reason: text("reason"),
    before: jsonb("before"),
    after: jsonb("after"),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("admin_audit_target_idx").on(t.targetType, t.targetId, t.at)],
);

// When each admin last opened a page, for "new since your last visit".
export const adminSeen = pgTable(
  "admin_seen",
  {
    adminEmail: text("admin_email").notNull(),
    page: text("page").notNull(),
    seenAt: timestamp("seen_at", { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex("admin_seen_admin_page_idx").on(t.adminEmail, t.page)],
);
