import { describe, expect, it } from "vitest";
import { EMPTY_DRAFT } from "@/lib/campaign-draft";
import { applyEdits, creatorStateFor, editsFromDraft } from "@/lib/campaign-sync";
import { getSampleCampaign } from "@/lib/sample-data";

const base = getSampleCampaign("studio-nine-s4")!;

describe("campaign-sync", () => {
  it("shows the brand's saved edits, never its money terms", () => {
    const edits = editsFromDraft({ ...EMPTY_DRAFT, name: " New title ", brief: "New brief", rules: "One\n\n Two ", tags: ["#x"], types: ["ugc"], rate: "9" });
    const c = applyEdits(base, edits);
    expect(c.title).toBe("New title");
    expect(c.brief).toBe("New brief");
    expect(c.rules).toEqual(["One", "Two"]);
    expect(c.types).toEqual(["ugc"]);
    expect(c.rates).toBe(base.rates);
    expect(c.budgetCents).toBe(base.budgetCents);
  });

  it("keeps the campaign as it was when there are no edits or a field is left empty", () => {
    expect(applyEdits(base, null)).toBe(base);
    const c = applyEdits(base, editsFromDraft({ ...EMPTY_DRAFT }));
    expect(c.title).toBe(base.title);
    expect(c.rules).toEqual(base.rules);
  });

  it("tells creators when the brand pauses or ends", () => {
    expect(creatorStateFor("paused")).toBe("submissions_paused");
    expect(creatorStateFor("ending")).toBe("ended");
    expect(creatorStateFor("refunding")).toBe("ended");
    expect(creatorStateFor("out_of_budget")).toBe("budget_exhausted");
    expect(creatorStateFor("live")).toBeNull();
    expect(creatorStateFor(null)).toBeNull();
  });
});
