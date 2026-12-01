import { describe, expect, it } from "vitest";
import { engagementRate, rejectReady, rejectionText, reviewChecks, SOMETHING_ELSE, timeLeft, visitSummary } from "@/lib/review";

const now = new Date("2026-11-17T12:00:00Z");
const inMinutes = (m: number) => new Date(now.getTime() + m * 60_000);

describe("timeLeft", () => {
  it("counts down in hours, amber under 12", () => {
    expect(timeLeft(inMinutes(28 * 60 + 10), now)).toMatchObject({ label: "28h left", tone: "secondary" });
    expect(timeLeft(inMinutes(7 * 60), now)).toMatchObject({ label: "7h left", tone: "warning" });
  });

  it("goes overdue instead of approving itself", () => {
    expect(timeLeft(inMinutes(30), now)).toMatchObject({ label: "Under 1h left", tone: "warning" });
    expect(timeLeft(inMinutes(0), now)).toMatchObject({ state: "overdue", label: "Overdue", tone: "destructive" });
    expect(timeLeft(inMinutes(-5), now)).toMatchObject({ state: "overdue", label: "Overdue" });
    expect(timeLeft(inMinutes(-26 * 60), now)).toMatchObject({ label: "Overdue 1d" });
  });
});

describe("engagementRate", () => {
  it("adds likes, comments and shares per view", () => {
    expect(engagementRate({ views: 18_400, likes: 1_200, comments: 86, shares: 41 })).toBe("7.2%");
    expect(engagementRate({ views: 1_000, likes: 0, comments: 0, shares: 0 })).toBe("0.0%");
  });

  it("shows a dash before any views", () => {
    expect(engagementRate({ views: 0, likes: 3, comments: 0, shares: 0 })).toBe("–");
  });
});

describe("reviewChecks", () => {
  it("passes a clean clip", () => {
    const c = reviewChecks({ creatorName: "Kingsley Eze", postedToSubmitMinutes: 6 });
    expect(c.summary).toBe("All checks passed");
    expect(c.clean).toBe(true);
    expect(c.items[1].text).toBe("Submitted 6 minutes after posting");
    expect(c.items[3].text).toBe("No unusual view jumps"); // never claims views are "real" (v1 can't prove it)
  });

  it("names the warning in plain words", () => {
    const c = reviewChecks({ creatorName: "Ngozi Bello", postedToSubmitMinutes: 1, warning: "views_spike" });
    expect(c.summary).toBe("1 warning: views jumped suddenly");
    expect(c.clean).toBe(false);
    expect(c.items[1].text).toBe("Submitted 1 minute after posting");
  });
});

describe("rejecting", () => {
  it("needs a rule, and a note for something else", () => {
    expect(rejectReady([], "")).toEqual({ ok: false, label: "Pick a rule" });
    expect(rejectReady(["Captions on every clip"], "")).toEqual({ ok: true });
    expect(rejectReady([SOMETHING_ELSE], " ")).toEqual({ ok: false, label: "Add a note" });
    expect(rejectReady([SOMETHING_ELSE], "Wrong episode")).toEqual({ ok: true });
  });

  it("tells the creator exactly what they missed", () => {
    expect(rejectionText(["Captions on every clip", "Tag @studionine in the caption"])).toBe(
      "Missed: Captions on every clip, Tag @studionine in the caption",
    );
    expect(rejectionText(["Captions on every clip", SOMETHING_ELSE], "Audio cuts out")).toBe("Missed: Captions on every clip. Audio cuts out");
    expect(rejectionText([SOMETHING_ELSE], "Wrong episode")).toBe("Wrong episode");
  });
});

describe("visitSummary", () => {
  it("sums up the visit", () => {
    expect(visitSummary({ count: 3, cents: 4_059 }, 1)).toBe("You approved 3 clips ($40.59 so far) and rejected 1.");
    expect(visitSummary({ count: 1, cents: 3_036 }, 0)).toBe("You approved 1 clip ($30.36 so far).");
    expect(visitSummary({ count: 0, cents: 0 }, 2)).toBe("You rejected 2 clips.");
    expect(visitSummary({ count: 0, cents: 0 }, 0)).toBeNull();
  });
});
