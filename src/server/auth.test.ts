import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Database } from "@/server/db";
import { testDb } from "@/test/db";

// The real sign-in setup against an in-memory database, with emails caught instead of sent.
const mocks = vi.hoisted(() => {
  process.env.BETTER_AUTH_SECRET = "test-secret-that-is-long-enough-0123456789";
  process.env.BETTER_AUTH_URL = "https://clippifi.com";
  return { db: undefined as unknown, sendEmail: vi.fn(async () => {}) };
});
vi.mock("@/server/db", () => ({
  db: new Proxy({}, { get: (_, key) => {
    const value = Reflect.get(mocks.db as object, key);
    return typeof value === "function" ? value.bind(mocks.db) : value;
  } }),
}));
vi.mock("@/server/email", () => ({ sendEmail: mocks.sendEmail }));

const { auth } = await import("@/server/auth");
const { betaAllowlist, rateLimit, user, waitlist } = await import("@/server/db/schema");

const EMAIL = "ada@x.test";
const post = (path: string, body: object) =>
  auth.handler(
    new Request(`https://clippifi.com/api/auth${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "https://clippifi.com", "x-forwarded-for": "203.0.113.7" },
      body: JSON.stringify(body),
    }),
  );
const askForCode = () => post("/email-otp/send-verification-otp", { email: EMAIL, type: "sign-in" });

describe("sign-in codes", { timeout: 60_000 }, () => {
  let db: Database;
  beforeAll(async () => {
    db = await testDb();
    mocks.db = db;
    await db.insert(betaAllowlist).values({ email: EMAIL });
    await db.insert(user).values({ id: "ada", name: "Ada", email: EMAIL, emailVerified: true });
  }, 60_000);
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T12:00:00Z") });
    mocks.sendEmail.mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it("allows 5 an hour per email, even after Better Auth cleans its own table", async () => {
    for (let i = 0; i < 5; i++) expect((await askForCode()).status).toBe(200);
    expect((await askForCode()).status).toBe(429);

    // Past Better Auth's one-minute window: this request makes it delete its old rows.
    vi.setSystemTime(new Date("2026-12-25T12:02:00Z"));
    expect((await askForCode()).status).toBe(429);
    expect(mocks.sendEmail).toHaveBeenCalledTimes(5);

    vi.setSystemTime(new Date("2026-12-25T13:00:01Z"));
    expect((await askForCode()).status).toBe(200);
  });

  // We have no passwords, so nothing may send or accept a password-reset code.
  it.each(["/email-otp/request-password-reset", "/forget-password/email-otp", "/email-otp/reset-password"])(
    "%s is switched off",
    async (path) => {
      await db.delete(rateLimit);
      const res = await post(path, { email: EMAIL, otp: "123456", password: "a-long-password" });
      expect(res.status).toBe(404);
      expect(mocks.sendEmail).not.toHaveBeenCalled();
    },
  );

  // Google sign-ups reach this step with an email Google has confirmed.
  it("puts someone without an invite on the waitlist instead of making an account", async () => {
    const { internalAdapter } = await auth.$context;
    await expect(
      internalAdapter.createUser({ email: "new@x.test", name: "New Person", emailVerified: true }, { method: "oauth" } as never),
    ).rejects.toMatchObject({ body: { code: "WAITLISTED" } });
    expect(await db.select().from(waitlist)).toMatchObject([{ email: "new@x.test", name: "New Person", status: "waiting" }]);
    expect(await db.select().from(user)).toHaveLength(1);
  });

  it("emails sign-in codes only", async () => {
    vi.setSystemTime(new Date("2026-12-25T18:00:00Z"));
    await post("/email-otp/send-verification-otp", { email: EMAIL, type: "forget-password" });
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });
});
