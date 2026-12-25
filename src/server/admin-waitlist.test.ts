import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import { adminAudit, appRateLimit, betaAllowlist, session, user, waitlist } from "@/server/db/schema";
import {
  countWaiting,
  countWaitlist,
  invite,
  listWaitlist,
  markJoined,
  markJoinedAfterSignIn,
  markSeen,
  nextWaiting,
  resend,
  revoke,
  type Deps,
} from "@/server/admin-waitlist";
import { testDb } from "@/test/db";

// One database for the file (building one takes seconds); every test starts from empty tables.
let db: Database;
const ADMIN = "boss@clippifi.test";

async function reset() {
  db ??= await testDb();
  for (const t of [adminAudit, betaAllowlist, waitlist, session, user, appRateLimit]) await db.delete(t);
}

async function seed(n: number, role = "creator", start = Date.UTC(2026, 10, 1)) {
  const rows = Array.from({ length: n }, (_, i) => ({
    id: `${role}-${String(i).padStart(3, "0")}`,
    email: `${role}${i}@x.test`,
    name: `Person ${i}`,
    role,
    createdAt: new Date(start + i * 60_000),
  }));
  await db.insert(waitlist).values(rows);
  return rows;
}

function deps(over: Partial<Deps> = {}): Deps {
  return { db, send: vi.fn(async () => {}), siteUrl: "https://clippifi.com", dailyCap: 30, ...over };
}

describe("admin waitlist", { timeout: 60_000 }, () => {
  beforeEach(reset, 60_000);

  it("invites one person: allowlist, status, audit, then the email", async () => {
    await seed(1);
    const d = deps();
    const r = await invite(d, ADMIN, { ids: ["creator-000"] }, { brandsOpen: true });
    expect(r).toMatchObject({ ok: true, invited: 1, skipped: 0, emailFailed: 0 });
    expect(await db.select().from(betaAllowlist)).toHaveLength(1);
    const [row] = await db.select().from(waitlist);
    expect(row.status).toBe("invited");
    expect(row.invitedBy).toBe(ADMIN);
    expect(row.inviteEmailSentAt).not.toBeNull();
    const [log] = await db.select().from(adminAudit);
    expect(log).toMatchObject({ action: "invite", targetId: "creator-000", actorEmail: ADMIN });
    // The email is fixed copy: never the name the person typed.
    const sent = vi.mocked(d.send).mock.calls[0][0];
    expect(sent.text).not.toContain("Person 0");
    expect(sent.text).toContain("Use this email address to sign in.");
  });

  it("skips someone already on the allowlist without emailing them", async () => {
    await seed(2);
    await db.insert(betaAllowlist).values({ email: "creator1@x.test" });
    const d = deps();
    const r = await invite(d, ADMIN, { ids: ["creator-000", "creator-001"] }, { brandsOpen: true });
    expect(r).toMatchObject({ ok: true, invited: 1, skipped: 1 });
    expect(d.send).toHaveBeenCalledTimes(1);
  });

  it("can't invite the same person twice", async () => {
    await seed(1);
    const d = deps();
    const [a, b] = await Promise.all([
      invite(d, ADMIN, { ids: ["creator-000"] }, { brandsOpen: true }),
      invite(d, "other@clippifi.test", { ids: ["creator-000"] }, { brandsOpen: true }),
    ]);
    expect([a, b].map((r) => (r.ok ? r.invited : -1)).sort()).toEqual([0, 1]);
    expect(d.send).toHaveBeenCalledTimes(1);
  });

  it("invites the oldest N waiting for a role, and two runs pick different people", async () => {
    await seed(6);
    await seed(2, "brand");
    const d = deps();
    const [a, b] = await Promise.all([
      invite(d, ADMIN, { role: "creator", n: 3 }, { brandsOpen: true }),
      invite(d, "other@clippifi.test", { role: "creator", n: 3 }, { brandsOpen: true }),
    ]);
    const ids = [a, b].flatMap((r) => (r.ok ? r.rows.map((x) => x.id) : []));
    expect(new Set(ids).size).toBe(6);
    const brands = await db.select().from(waitlist).where(eq(waitlist.role, "brand"));
    expect(brands.every((x) => x.status === "waiting")).toBe(true);
  });

  it("won't invite brands while brands are closed", async () => {
    await seed(1, "brand");
    const r = await invite(deps(), ADMIN, { role: "brand", n: 1 }, { brandsOpen: false });
    expect(r.ok).toBe(false);
    const one = await invite(deps(), ADMIN, { ids: ["brand-000"] }, { brandsOpen: false });
    expect(one).toMatchObject({ ok: true, invited: 0, skipped: 1 });
    expect((await db.select().from(waitlist))[0].status).toBe("waiting");
  });

  it("keeps the invite when the email fails, and offers Resend", async () => {
    await seed(1);
    const failing = deps({ send: vi.fn(async () => Promise.reject(new Error("Resend down"))) });
    const r = await invite(failing, ADMIN, { ids: ["creator-000"] }, { brandsOpen: true });
    expect(r).toMatchObject({ ok: true, invited: 1, emailFailed: 1 });
    expect(r.ok && r.rows[0].emailFailed).toBe(true);
    expect((await db.select().from(betaAllowlist))).toHaveLength(1);
    const again = await resend(deps(), ADMIN, "creator-000");
    expect(again).toMatchObject({ ok: true, emailFailed: 0 });
    expect(again.ok && again.rows[0].emailFailed).toBe(false);
  });

  it("offers Resend when the server stopped before sending", async () => {
    await seed(1);
    const t0 = new Date(Date.UTC(2026, 11, 9, 10));
    await db.update(waitlist).set({ status: "invited", invitedAt: t0 }).where(eq(waitlist.id, "creator-000"));
    const soon = await listWaitlist(db, { tab: "invited", role: "all", sort: "newest" }, new Date(t0.getTime() + 60_000));
    expect(soon.rows[0].emailFailed).toBe(false);
    const later = await listWaitlist(db, { tab: "invited", role: "all", sort: "newest" }, new Date(t0.getTime() + 6 * 60_000));
    expect(later.rows[0].emailFailed).toBe(true);
  });

  it("stops at the daily cap without inviting anyone", async () => {
    await seed(5);
    const r = await invite(deps({ dailyCap: 3 }), ADMIN, { role: "creator", n: 5 }, { brandsOpen: true });
    expect(r.ok).toBe(false);
    expect(await db.select().from(betaAllowlist)).toHaveLength(0);
  });

  it("revokes: off the allowlist, marked removed, signed out, audited", async () => {
    await seed(1);
    await invite(deps(), ADMIN, { ids: ["creator-000"] }, { brandsOpen: true });
    await db.insert(user).values({ id: "u1", name: "P", email: "creator0@x.test", emailVerified: true });
    await db.insert(session).values({ id: "s1", token: "t", userId: "u1", expiresAt: new Date(Date.now() + 1e9) });
    await markJoined(db, "Creator0@X.test");
    expect((await db.select().from(waitlist))[0].status).toBe("approved");

    expect((await revoke({ db }, ADMIN, "creator-000", " ", [])).ok).toBe(false);
    const r = await revoke({ db }, ADMIN, "creator-000", "Spam account", []);
    expect(r.ok).toBe(true);
    expect(await db.select().from(betaAllowlist)).toHaveLength(0);
    expect(await db.select().from(session)).toHaveLength(0);
    expect((await db.select().from(waitlist))[0].status).toBe("removed");
    const logs = await db.select().from(adminAudit).where(eq(adminAudit.action, "revoke"));
    expect(logs[0].reason).toBe("Spam account");
  });

  it("never lets a removed person back in with Invite next, only when picked by hand", async () => {
    await seed(3);
    await invite(deps(), ADMIN, { ids: ["creator-000"] }, { brandsOpen: true });
    await revoke({ db }, ADMIN, "creator-000", "Spam account", []);

    expect((await nextWaiting(db, "creator", 10)).map((p) => p.id)).toEqual(["creator-001", "creator-002"]);
    expect(await countWaiting(db, "creator")).toBe(2);
    const bulk = await invite(deps(), ADMIN, { role: "creator", n: 10 }, { brandsOpen: true });
    expect(bulk).toMatchObject({ ok: true, invited: 2 });
    expect((await db.select().from(betaAllowlist)).map((r) => r.email)).not.toContain("creator0@x.test");

    const byHand = await invite(deps(), ADMIN, { ids: ["creator-000"] }, { brandsOpen: true });
    expect(byHand).toMatchObject({ ok: true, invited: 1 });
    const [row] = await db.select().from(waitlist).where(eq(waitlist.id, "creator-000"));
    expect(row.status).toBe("invited");
    const logs = await db.select().from(adminAudit).where(eq(adminAudit.targetId, "creator-000"));
    expect(logs.map((l) => (l.before as { status: string }).status)).toContain("removed");
  });

  it("never revokes yourself or another admin", async () => {
    await db.insert(waitlist).values([
      { id: "me", email: ADMIN, role: "creator", status: "invited" },
      { id: "co", email: "co@clippifi.test", role: "creator", status: "invited" },
    ]);
    expect((await revoke({ db }, ADMIN, "me", "x", [])).ok).toBe(false);
    expect((await revoke({ db }, ADMIN, "co", "x", ["co@clippifi.test"])).ok).toBe(false);
  });

  it("marks Joined after sign-in, and a failure never stops sign-in", async () => {
    await seed(1);
    await db.update(waitlist).set({ status: "invited" });
    await db.insert(user).values({ id: "u2", name: "P", email: "CREATOR0@x.test", emailVerified: true });
    await markJoinedAfterSignIn(db, "u2");
    expect((await db.select().from(waitlist))[0].status).toBe("approved");
    const broken = { select: () => { throw new Error("db down"); } } as unknown as Database;
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(markJoinedAfterSignIn(broken, "u2")).resolves.toBeUndefined();
    quiet.mockRestore();
  });

  it("Joined only moves invited rows", async () => {
    await seed(1);
    await markJoined(db, "creator0@x.test");
    expect((await db.select().from(waitlist))[0].status).toBe("waiting");
  });

  it("pages by cursor without skipping people after invites", async () => {
    await seed(120);
    const p1 = await listWaitlist(db, { tab: "waiting", role: "all", sort: "oldest" });
    expect(p1.rows).toHaveLength(50);
    await invite(deps({ dailyCap: 100 }), ADMIN, { ids: p1.rows.slice(0, 10).map((r) => r.id) }, { brandsOpen: true });
    const p2 = await listWaitlist(db, { tab: "waiting", role: "all", sort: "oldest", cursor: p1.nextCursor });
    expect(p2.rows[0].id).toBe("creator-050");
  });

  it("searches with % and _ taken literally", async () => {
    await db.insert(waitlist).values([
      { id: "a", email: "a_b@x.test", role: "creator" },
      { id: "b", email: "axb@x.test", role: "creator" },
    ]);
    const r = await listWaitlist(db, { tab: "all", role: "all", q: "a_b", sort: "newest" });
    expect(r.rows.map((x) => x.id)).toEqual(["a"]);
    expect((await countWaitlist(db, { role: "all", q: "%" })).all).toBe(0);
  });

  it("remembers the previous visit", async () => {
    const t1 = new Date(Date.UTC(2026, 11, 1));
    expect(await markSeen(db, ADMIN, "waitlist", t1)).toBeNull();
    expect(await markSeen(db, ADMIN, "waitlist", new Date(Date.UTC(2026, 11, 2)))).toEqual(t1);
  });
});
