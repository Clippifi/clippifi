import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { adminAudit, waitlist } from "@/server/db/schema";
import { testDb } from "@/test/db";

it("0005 marks people removed before the new status existed, and nobody else", { timeout: 60_000 }, async () => {
  const db = await testDb();
  await db.insert(waitlist).values(["removed-before", "never-invited", "removed-then-invited"].map((id) => ({
    id, email: `${id}@x.test`, status: id === "removed-then-invited" ? "invited" : "waiting",
  })));
  const log = (targetId: string, action: string, day: number) => ({
    id: `${targetId}-${action}`, actorEmail: "a@x.test", action, targetType: "waitlist", targetId, at: new Date(Date.UTC(2026, 11, day)),
  });
  await db.insert(adminAudit).values([
    log("removed-before", "invite", 1), log("removed-before", "revoke", 2),
    log("removed-then-invited", "revoke", 1), log("removed-then-invited", "invite", 2),
  ]);
  const backfill = readFileSync("drizzle/0005_own_rate_limits.sql", "utf8").split("--> statement-breakpoint").at(-1)!;
  await db.execute(sql.raw(backfill));
  const rows = await db.select({ id: waitlist.id, status: waitlist.status }).from(waitlist).orderBy(waitlist.id);
  expect(Object.fromEntries(rows.map((r) => [r.id, r.status]))).toEqual({
    "removed-before": "removed", "never-invited": "waiting", "removed-then-invited": "invited",
  });
});
