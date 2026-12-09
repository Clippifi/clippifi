import { describe, expect, it } from "vitest";
import { csvCell, decodeCursor, encodeCursor, inviteDailyCap, inviteEmail, likePattern, needsResend } from "./admin-waitlist";

describe("admin waitlist rules", () => {
  it("escapes CSV cells a spreadsheet would run", () => {
    for (const bad of ["=1+1", "+1", "-1", "@SUM(A1)", "\tx", "\rx"]) expect(csvCell(bad).replace(/^"/, "").startsWith("'")).toBe(true);
    expect(csvCell('say "hi", ok')).toBe('"say ""hi"", ok"');
    expect(csvCell(null)).toBe("");
  });
  it("takes % and _ literally in search", () => {
    expect(likePattern(" 50%_off ")).toBe("%50\\%\\_off%");
  });
  it("round-trips the cursor and rejects junk", () => {
    const row = { createdAt: new Date("2026-12-01T10:00:00Z"), id: "abc_1" };
    expect(decodeCursor(encodeCursor(row))).toEqual(row);
    expect(decodeCursor("nope")).toBeNull();
    expect(decodeCursor(undefined)).toBeNull();
  });
  it("defaults the daily cap to 30", () => {
    expect(inviteDailyCap(undefined)).toBe(30);
    expect(inviteDailyCap("0")).toBe(30);
    expect(inviteDailyCap("90")).toBe(90);
  });
  it("offers Resend for failed or never-sent invites only", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    const base = { status: "invited", invitedAt: new Date("2026-12-09T11:00:00Z"), inviteEmailSentAt: null, inviteEmailFailedAt: null };
    expect(needsResend(base, now)).toBe(true);
    expect(needsResend({ ...base, inviteEmailSentAt: now }, now)).toBe(false);
    expect(needsResend({ ...base, invitedAt: null }, now)).toBe(false);
    expect(needsResend({ ...base, status: "approved" }, now)).toBe(false);
  });
  it("writes role-specific invite emails", () => {
    expect(inviteEmail("brand", "https://x.com/").text).toContain("create your first campaign");
    expect(inviteEmail("creator", "https://x.com").text).toContain("https://x.com/login");
  });
});
