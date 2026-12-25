import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Database } from "@/server/db";
import { waitlist } from "@/server/db/schema";
import { addToWaitlist } from "@/server/waitlist";
import { testDb } from "@/test/db";

describe("addToWaitlist", () => {
  let db: Database;
  beforeAll(async () => {
    db = await testDb();
  }, 60_000);
  beforeEach(() => db.delete(waitlist));
  const only = async () => {
    const rows = await db.select().from(waitlist);
    expect(rows).toHaveLength(1);
    return rows[0];
  };

  it("takes the email first, then the name and role, on one row", async () => {
    await addToWaitlist(db, { email: " Ada@X.test " });
    expect(await only()).toMatchObject({ email: "ada@x.test", name: null, role: "creator", status: "waiting" });
    await addToWaitlist(db, { email: "ada@x.test", name: "Ada", role: "brand" });
    expect(await only()).toMatchObject({ name: "Ada", role: "brand" });
  });

  it("keeps a brand a brand when they try to sign in later", async () => {
    await addToWaitlist(db, { email: "ada@x.test", role: "brand" });
    await addToWaitlist(db, { email: "ada@x.test" });
    expect((await only()).role).toBe("brand");
  });

  it("never renames anyone, and leaves invited and removed people alone", async () => {
    await addToWaitlist(db, { email: "ada@x.test", name: "Ada", role: "creator" });
    await addToWaitlist(db, { email: "ada@x.test", name: "Someone else", role: "brand" });
    expect(await only()).toMatchObject({ name: "Ada", role: "creator" });
    for (const status of ["invited", "removed"]) {
      await db.update(waitlist).set({ status, name: null });
      await addToWaitlist(db, { email: "ada@x.test", name: "Ada", role: "brand" });
      expect(await only()).toMatchObject({ status, name: null, role: "creator" });
    }
  });
});
