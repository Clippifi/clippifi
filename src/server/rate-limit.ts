import "server-only";
import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db, type Database } from "@/server/db";
import { rateLimit } from "@/server/db/schema";

// A fixed-window counter in the database, so the limit holds across every server
// instance. `cost` lets one call use several units (a batch of 50 invites costs 50).
// One statement: the update runs only when the units fit, so a refused call uses nothing
// and two parallel calls can never pass the limit together.
export async function hit(key: string, max: number, windowSeconds: number, cost = 1) {
  return hitIn(db, key, max, windowSeconds, cost);
}

/** `hit` against a given database (tests pass an in-memory one). */
export async function hitIn(db: Database, key: string, max: number, windowSeconds: number, cost = 1) {
  const now = Date.now();
  const windowStart = now - windowSeconds * 1000;
  if (cost > max) return { allowed: false, retryAfterSeconds: windowSeconds };
  const rows = await db
    .insert(rateLimit)
    .values({ id: randomUUID(), key, count: cost, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${rateLimit.lastRequest} < ${windowStart} then ${cost} else ${rateLimit.count} + ${cost} end`,
        lastRequest: sql`case when ${rateLimit.lastRequest} < ${windowStart} then ${now} else ${rateLimit.lastRequest} end`,
      },
      setWhere: sql`${rateLimit.lastRequest} < ${windowStart} or ${rateLimit.count} + ${cost} <= ${max}`,
    })
    .returning({ count: rateLimit.count, lastRequest: rateLimit.lastRequest });
  if (rows.length > 0) return { allowed: true, retryAfterSeconds: 0 };
  const [row] = await db.select({ lastRequest: rateLimit.lastRequest }).from(rateLimit).where(eq(rateLimit.key, key)).limit(1);
  const retryAfterSeconds = Math.max(1, Math.ceil(((row?.lastRequest ?? now) + windowSeconds * 1000 - now) / 1000));
  return { allowed: false, retryAfterSeconds };
}
