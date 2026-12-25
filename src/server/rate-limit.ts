import "server-only";
import { eq, lte, sql } from "drizzle-orm";
import { db, type Database } from "@/server/db";
import { appRateLimit } from "@/server/db/schema";

// A fixed-window counter in the database, so the limit holds across every server
// instance. `cost` lets one call use several units (a batch of 50 invites costs 50).
// One statement: the update runs only when the units fit, so a refused call uses nothing
// and two parallel calls can never pass the limit together.
export async function hit(key: string, max: number, windowSeconds: number, cost = 1) {
  return hitIn(db, key, max, windowSeconds, cost);
}

/** `hit` against a given database (tests pass an in-memory one). */
export async function hitIn(db: Database, key: string, max: number, windowSeconds: number, cost = 1) {
  const now = new Date();
  if (cost > max) return { allowed: false, retryAfterSeconds: windowSeconds };
  const expiresAt = new Date(now.getTime() + windowSeconds * 1000);
  const expired = lte(appRateLimit.expiresAt, now);
  const rows = await db
    .insert(appRateLimit)
    .values({ key, count: cost, expiresAt })
    .onConflictDoUpdate({
      target: appRateLimit.key,
      set: {
        count: sql`case when ${expired} then ${cost} else ${appRateLimit.count} + ${cost} end`,
        expiresAt: sql`case when ${expired} then excluded.expires_at else ${appRateLimit.expiresAt} end`,
      },
      setWhere: sql`${expired} or ${appRateLimit.count} + ${cost} <= ${max}`,
    })
    .returning({ key: appRateLimit.key });
  if (rows.length > 0) {
    // Housekeeping: finished limits go, running ones stay. A failure here must never block anyone.
    await db.delete(appRateLimit).where(expired).catch((err) => console.error("[rate-limit] cleanup failed", err));
    return { allowed: true, retryAfterSeconds: 0 };
  }
  const [row] = await db.select({ expiresAt: appRateLimit.expiresAt }).from(appRateLimit).where(eq(appRateLimit.key, key)).limit(1);
  const waitMs = (row?.expiresAt ?? expiresAt).getTime() - now.getTime();
  return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(waitMs / 1000)) };
}
