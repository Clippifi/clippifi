import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Our own limits (src/server/rate-limit.ts): sign-in codes per email, waitlist joins per IP,
// invite emails. One row per key, and each row lasts exactly as long as its limit.
export const appRateLimit = pgTable(
  "app_rate_limit",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("app_rate_limit_expires_idx").on(t.expiresAt)],
);
