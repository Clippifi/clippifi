import { randomUUID } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { Database } from "@/server/db";
import { waitlist } from "@/server/db/schema";
import { normalizeEmail } from "@/lib/access-rules";
import type { WaitlistRole } from "@/lib/waitlist-input";

/**
 * Puts an email on the waitlist. Trying to sign in without an invite is enough; a name and role
 * can follow. They fill in a row that has no name yet and is still waiting, and never change
 * anyone who is named, invited or removed.
 */
export async function addToWaitlist(db: Database, person: { email: string; name?: string | null; role?: WaitlistRole }) {
  await db
    .insert(waitlist)
    .values({ id: randomUUID(), email: normalizeEmail(person.email), name: person.name?.trim() || null, role: person.role ?? "creator" })
    .onConflictDoUpdate({
      target: waitlist.email,
      set: { name: sql`excluded.name`, ...(person.role && { role: person.role }) },
      setWhere: and(isNull(waitlist.name), eq(waitlist.status, "waiting")),
    });
}
