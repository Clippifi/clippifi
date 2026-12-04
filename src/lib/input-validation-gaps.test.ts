import { describe, expect, it } from "vitest";
import { draftErrors, EMPTY_DRAFT, parseDrafts, type CampaignDraft } from "@/lib/campaign-draft";
import { checkClipLinks, clipLinkPlatform } from "@/lib/clip-links";
import { hourIn } from "@/lib/format";
import { linkErrorMessage } from "@/lib/link-account";
import { isTikTokHost, parseTikTokLink } from "@/lib/tiktok-link";

const TODAY = "2026-12-04";
const validDraft: CampaignDraft = {
  ...EMPTY_DRAFT,
  name: "Launch Campaign",
  types: ["clipping"],
  category: "Business",
  brief: "Cut the best 30 second highlights with captions and strong hook.",
  sourceLinks: [{ url: "https://drive.google.com/drive/folders/abc", label: "" }],
  thumbnail: "data:image/jpeg;base64,AA",
  referenceLinks: [{ url: "https://notion.so/brief", label: "" }],
  rate: "1.50",
  minPayout: "5",
  maxPerClip: "100",
};

describe("link-account coverage", () => {
  it("maps Better Auth OAuth link errors to user-facing messages with safe fallback", () => {
    expect(linkErrorMessage("account_already_linked_to_different_user")).toMatch(/already connected/i);
    expect(linkErrorMessage("access_denied")).toMatch(/cancelled/i);
    expect(linkErrorMessage("signup_disabled")).toMatch(/sign in/i);
    expect(linkErrorMessage("unexpected_vendor_code_<script>")).toBe("We couldn't connect TikTok. Try again.");
  });
});

describe("TikTok link & clip link security/dedup gaps", () => {
  it("rejects lookalike TikTok domains, HTTP downgrade, and credentials in isTikTokHost", () => {
    expect(isTikTokHost("http://www.tiktok.com/@a/video/123")).toBe(false);
    expect(isTikTokHost("https://tiktok.com.attacker.tld/@a/video/123")).toBe(false);
    expect(isTikTokHost("https://127.0.0.1/@a/video/123")).toBe(false);
  });

  // BUG HUNT: decodeURIComponent(music[1]) throws URIError on invalid %-encodings (blocks render + server action).
  it.fails("returns other instead of throwing URIError on invalid percent-encoding in sound path", () => {
    expect(() => parseTikTokLink("https://www.tiktok.com/music/%ZZ-1234567")).not.toThrow();
  });

  // BUG HUNT: URL comparison in checkClipLinks checks raw strings only, so tracking params / trailing slash / www bypass dedup.
  it.fails("rejects canonical duplicate clip URLs in the same paste batch", () => {
    const res = checkClipLinks(
      "https://www.tiktok.com/@creator/video/7400000000\nhttps://tiktok.com/@creator/video/7400000000/?is_from_webapp=1",
      ["tiktok"],
    );
    expect(res[1].ok).toBe(false);
  });

  // BUG HUNT: `url.searchParams.has("v")` matches an empty `?v=` value.
  it.fails("rejects YouTube /watch URLs with an empty v= parameter", () => {
    expect(clipLinkPlatform("https://www.youtube.com/watch?v=")).toBeNull();
  });
});

describe("campaign draft parsing & validation gaps", () => {
  // BUG HUNT: a single corrupted entry inside clippifi:campaign-drafts causes parseDrafts' outer try/catch
  // to discard every valid draft in storage.
  it.fails("preserves valid drafts when another draft entry in storage is corrupted", () => {
    const raw = JSON.stringify({
      corrupt: { draft: null, step: "basics", updatedAt: "2026-12-04T00:00:00Z" },
      good: { draft: validDraft, step: "review", updatedAt: "2026-12-04T00:00:00Z" },
    });
    const parsed = parseDrafts(raw);
    expect(parsed.good?.draft.name).toBe("Launch Campaign");
  });

  // BUG HUNT: draftErrors error message claims "Each link must start with https://" while isUrl permits http://.
  it.fails("enforces https:// on creator referenceLinks to match the error copy", () => {
    const errs = draftErrors({ ...validDraft, referenceLinks: [{ url: "http://example.com/brief", label: "" }] }, "brief", TODAY);
    expect(errs.referenceLinks).toBeDefined();
  });

  // BUG HUNT: wizard's isTikTokUrl allows http://vm.tiktok.com/..., whereas SoundCheck / lookUpTikTokSound require https://.
  it.fails("matches server isTikTokHost https:// requirement for soundUrl", () => {
    const errs = draftErrors({ ...validDraft, types: ["sound"], soundUrl: "http://vm.tiktok.com/ZMabc/" }, "brief", TODAY);
    expect(errs.soundUrl).toBeDefined();
  });

  // BUG HUNT: no upper bound on maxPerClip allows unsafe integer cents (> Number.MAX_SAFE_INTEGER).
  it.fails("caps maxPerClip within safe integer / business budget bounds", () => {
    const errs = draftErrors({ ...validDraft, maxPerClip: "100000000000000" }, "earn", TODAY);
    expect(errs.maxPerClip).toBeDefined();
  });
});

describe("timezone formatting safety", () => {
  // BUG HUNT: unknown timeZone strings throw uncaught RangeError via Intl.DateTimeFormat.
  it.fails("handles an unknown timeZone without throwing RangeError in hourIn", () => {
    expect(() => hourIn("Mars/Olympus_Mons")).not.toThrow();
  });
});
