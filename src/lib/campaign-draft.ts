// A campaign the brand is still writing in the wizard (D4.2). Fields hold what the brand typed
// (strings), so half-typed amounts survive; `draftTerms` turns them into cents and views, and
// `draftErrors` says what blocks each step. The engine (E2) checks the same rules again on save.

import { MIN_CAMPAIGN_BUDGET_CENTS } from "@/lib/brand-math";
import type { Campaign, CampaignType } from "@/lib/sample-data";
import { parseAmountCents } from "@/lib/withdraw";

// SAMPLE: unfinished campaigns are kept on this device, each under its own id (?draft= in the
// wizard's address), until the engine stores drafts (E2). "New campaign" always starts empty;
// Back from checkout returns to the same draft by its id.
export const DRAFTS_KEY = "clippifi:campaign-drafts";
export type SavedDraft = { draft: CampaignDraft; step: number; updatedAt: string };

export function parseDrafts(raw: string | null | undefined): Record<string, SavedDraft> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, SavedDraft>;
  } catch {
    return {};
  }
}

export function readDraftsRaw(): string | null {
  try {
    return localStorage.getItem(DRAFTS_KEY);
  } catch {
    return null; // private windows can block storage
  }
}

/** Saves (or, with null, forgets) one draft. Storage blocked: the wizard still works in memory. */
export function storeDraft(id: string, saved: SavedDraft | null) {
  try {
    const all = parseDrafts(localStorage.getItem(DRAFTS_KEY));
    if (saved) all[id] = saved;
    else delete all[id];
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(all));
  } catch {}
}

export const NAME_MAX = 60;
export const BRIEF_MIN = 20;
export const BRIEF_MAX = 600;
export const RULES_MAX = 10;
/** Rates per 1,000 views a brand can set: $0.10 to $50. */
export const MIN_RATE_CENTS = 10;
export const MAX_RATE_CENTS = 5_000;
export const MAX_MIN_VIEWS = 1_000_000;

export const BANNER_PRESETS = [
  { from: "#2b1d4f", to: "#6b4fd8" },
  { from: "#1e3a8a", to: "#06b6d4" },
  { from: "#7c2d12", to: "#db2777" },
  { from: "#14532d", to: "#65a30d" },
  { from: "#1c1917", to: "#78716c" },
  { from: "#713f12", to: "#eab308" },
] as const;

export type CampaignDraft = {
  name: string;
  type: CampaignType;
  category: string;
  brief: string;
  sourceLinks: string; // one per line
  banner: number; // index into BANNER_PRESETS until image upload exists
  rules: string; // one per line
  tag: string;
  soundUrl: string;
  referenceLinks: string; // one per line
  rate: string; // dollars per 1,000 views
  minViews: string;
  maxPerClip: string; // dollars
  maxPerCreator: string; // dollars, empty = no limit
  budget: string; // dollars
  startDate: string; // yyyy-mm-dd, empty = as soon as funded
  endDate: string; // yyyy-mm-dd, empty = until the budget is spent
};

export const EMPTY_DRAFT: CampaignDraft = {
  name: "",
  type: "clipping",
  category: "",
  brief: "",
  sourceLinks: "",
  banner: 0,
  rules: "",
  tag: "",
  soundUrl: "",
  referenceLinks: "",
  rate: "1.50",
  minViews: "1000",
  maxPerClip: "100",
  maxPerCreator: "",
  budget: "1000",
  startDate: "",
  endDate: "",
};

export const isEmptyDraft = (d: CampaignDraft) => JSON.stringify({ ...EMPTY_DRAFT, ...d }) === JSON.stringify(EMPTY_DRAFT);

/** The most recently touched unfinished draft other than `except`, to offer "Continue". */
export function latestDraft(all: Record<string, SavedDraft>, except?: string): { id: string; saved: SavedDraft } | null {
  const found = Object.entries(all)
    .filter(([id, s]) => id !== except && !isEmptyDraft(s.draft))
    .sort((a, b) => b[1].updatedAt.localeCompare(a[1].updatedAt))[0];
  return found ? { id: found[0], saved: found[1] } : null;
}


export type DraftStep = "brief" | "rules" | "terms" | "preview";
export const DRAFT_STEPS: { id: DraftStep; label: string }[] = [
  { id: "brief", label: "Brief" },
  { id: "rules", label: "Rules" },
  { id: "terms", label: "Pay and budget" },
  { id: "preview", label: "Preview" },
];

/** Which step each field is on, so the preview can send the brand back to fix it. */
export const FIELD_STEP: Record<keyof CampaignDraft, DraftStep> = {
  name: "brief",
  type: "brief",
  category: "brief",
  brief: "brief",
  sourceLinks: "brief",
  banner: "brief",
  rules: "rules",
  tag: "rules",
  soundUrl: "rules",
  referenceLinks: "rules",
  rate: "terms",
  minViews: "terms",
  maxPerClip: "terms",
  maxPerCreator: "terms",
  budget: "terms",
  startDate: "terms",
  endDate: "terms",
};

export const lines = (text: string) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

const isUrl = (s: string) => {
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};

const isTikTokUrl = (s: string) => {
  if (!isUrl(s)) return false;
  const host = new URL(s).hostname.replace(/^www\.|^vm\.|^vt\.|^m\./, "");
  return host === "tiktok.com";
};

export function parseViews(text: string): number | null {
  const clean = text.replace(/[,\s]/g, "");
  return /^\d+$/.test(clean) ? Number(clean) : null;
}

/** The draft's money terms in cents and views; null where the brand typed something unreadable. */
export function draftTerms(d: CampaignDraft) {
  return {
    rateCents: parseAmountCents(d.rate),
    minViews: parseViews(d.minViews),
    maxPerClipCents: parseAmountCents(d.maxPerClip),
    maxPerCreatorCents: d.maxPerCreator.trim() === "" ? null : parseAmountCents(d.maxPerCreator),
    budgetCents: parseAmountCents(d.budget),
  };
}

/** Roughly how many verified views a budget buys at a rate (before any clip hits its cap). */
export function estimateViews(budgetCents: number, rateCents: number): number {
  if (rateCents <= 0) return 0;
  return Math.floor((budgetCents * 1000) / rateCents);
}

/** What a clip has earned when it reaches the minimum views (the minimum payout). */
export function minPayoutCentsFor(rateCents: number, minViews: number): number {
  return Math.ceil((rateCents * minViews) / 1000);
}

export type DraftErrors = Partial<Record<keyof CampaignDraft, string>>;

/** What blocks a step. `today` is yyyy-mm-dd in the launch time zone. */
export function draftErrors(d: CampaignDraft, step: DraftStep, today: string): DraftErrors {
  const e: DraftErrors = {};
  const check = (s: DraftStep) => step === s || step === "preview";

  if (check("brief")) {
    if (d.name.trim().length < 3) e.name = "Give the campaign a name (at least 3 characters).";
    if (d.category === "") e.category = "Choose a category.";
    if (d.brief.trim().length < BRIEF_MIN) e.brief = `Tell creators what to make (at least ${BRIEF_MIN} characters).`;
    if (lines(d.sourceLinks).some((l) => !isUrl(l))) e.sourceLinks = "Each line should be a web link, like https://drive.google.com/…";
  }

  if (check("rules")) {
    if (lines(d.rules).length > RULES_MAX) e.rules = `Keep it to ${RULES_MAX} rules or fewer.`;
    if (d.tag.trim() !== "" && !/^[@#][\w.]{2,}$/.test(d.tag.trim())) e.tag = "Use one @handle or #hashtag, like @yourbrand.";
    if (d.soundUrl.trim() !== "" && !isTikTokUrl(d.soundUrl.trim())) e.soundUrl = "Paste the sound's TikTok link.";
    if (lines(d.referenceLinks).some((l) => !isUrl(l))) e.referenceLinks = "Each line should be a web link, like https://notion.so/…";
  }

  if (check("terms")) {
    const t = draftTerms(d);
    if (t.rateCents === null) e.rate = "Enter a rate like 1.50.";
    else if (t.rateCents < MIN_RATE_CENTS || t.rateCents > MAX_RATE_CENTS) e.rate = "Pick a rate between $0.10 and $50 per 1,000 views.";

    if (t.minViews === null) e.minViews = "Enter a whole number of views, like 1000.";
    else if (t.minViews > MAX_MIN_VIEWS) e.minViews = "Keep the minimum at 1,000,000 views or fewer.";

    if (t.budgetCents === null) e.budget = "Enter a budget like 1000.";
    else if (t.budgetCents < MIN_CAMPAIGN_BUDGET_CENTS) e.budget = "The minimum budget is $200.";

    if (t.maxPerClipCents === null) e.maxPerClip = "Enter an amount like 100.";
    else if (t.rateCents !== null && t.minViews !== null && t.maxPerClipCents <= minPayoutCentsFor(t.rateCents, t.minViews))
      e.maxPerClip = "Set it above what a clip earns at the minimum views, or no clip can earn past it.";
    else if (t.budgetCents !== null && t.maxPerClipCents > t.budgetCents) e.maxPerClip = "One clip can't earn more than the whole budget.";

    if (d.maxPerCreator.trim() !== "") {
      if (t.maxPerCreatorCents === null) e.maxPerCreator = "Enter an amount like 500, or leave it empty.";
      else if (t.maxPerClipCents !== null && t.maxPerCreatorCents < t.maxPerClipCents) e.maxPerCreator = "Set it at least as high as the cap per clip.";
      else if (t.budgetCents !== null && t.maxPerCreatorCents > t.budgetCents) e.maxPerCreator = "One creator can't earn more than the whole budget.";
    }

    if (d.startDate !== "" && d.startDate < today) e.startDate = "Pick today or a later date.";
    const from = d.startDate || today;
    if (d.endDate !== "" && d.endDate <= from) e.endDate = "End it after the start date.";
  }

  return e;
}

/** The draft as creators would see it on Discover: the same Campaign shape, TikTok only. */
export function previewCampaign(d: CampaignDraft, brand: Campaign["brand"], now: Date): Campaign {
  const t = draftTerms(d);
  const rateCents = t.rateCents ?? 0;
  return {
    id: "preview",
    brand,
    title: d.name.trim() || "Your campaign",
    brief: d.brief.trim(),
    type: d.type,
    platforms: ["tiktok"],
    state: "active",
    rates: {
      tiktok: {
        rateCents,
        minPayoutCents: minPayoutCentsFor(rateCents, t.minViews ?? 0),
        maxPerClipCents: t.maxPerClipCents ?? 0,
      },
    },
    budgetCents: t.budgetCents ?? 0,
    spentCents: 0,
    creators: 0,
    maxPerCreatorCents: t.maxPerCreatorCents ?? t.budgetCents ?? 0,
    launchedAt: now,
    fastReview: false,
    banner: BANNER_PRESETS[d.banner] ?? BANNER_PRESETS[0],
    rules: lines(d.rules),
    referenceFiles: lines(d.referenceLinks).length,
    joined: false,
  };
}
