import { beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { hitIn } from "@/server/rate-limit";
import { testDb } from "@/test/db";

describe("hit with a cost", () => {
  let db: Database;
  beforeAll(async () => {
    db = await testDb();
  }, 60_000);

  it("counts the cost and refuses without using anything", async () => {
    expect((await hitIn(db, "k", 200, 3600, 150)).allowed).toBe(true);
    const refused = await hitIn(db, "k", 200, 3600, 60);
    expect(refused.allowed).toBe(false);
    expect(refused.retryAfterSeconds).toBeGreaterThan(0);
    // The refusal used nothing: 50 more still fit.
    expect((await hitIn(db, "k", 200, 3600, 50)).allowed).toBe(true);
    expect((await hitIn(db, "k", 200, 3600, 1)).allowed).toBe(false);
  });

  it("never lets parallel batches past the limit", async () => {
    await hitIn(db, "p", 200, 3600, 180);
    const results = await Promise.all([hitIn(db, "p", 200, 3600, 15), hitIn(db, "p", 200, 3600, 15)]);
    expect(results.filter((r) => r.allowed)).toHaveLength(1);
  });

  it("keeps one-at-a-time callers working", async () => {
    for (let i = 0; i < 5; i++) expect((await hitIn(db, "otp", 5, 3600)).allowed).toBe(true);
    expect((await hitIn(db, "otp", 5, 3600)).allowed).toBe(false);
  });

  it("refuses a cost bigger than the whole limit", async () => {
    expect((await hitIn(db, "big", 10, 3600, 11)).allowed).toBe(false);
  });
});
