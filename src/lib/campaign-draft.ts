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
/** `step` is the step id; drafts saved before the v2 steps hold a number and reopen on step 1. */
export type SavedDraft = { draft: CampaignDraft; step: DraftStep | number; updatedAt: string };

export function parseDrafts(raw: string | null | undefined): Record<string, SavedDraft> {
  if (!raw) return {};
  try {
    const all = JSON.parse(raw) as Record<string, SavedDraft>;
    // Drafts saved before campaigns could have several types held one `type`.
    for (const s of Object.values(all)) {
      const old = s.draft as CampaignDraft & { type?: CampaignType; minViews?: string; tag?: string };
      if (!Array.isArray(old.tags)) old.tags = old.tag?.trim() ? [normalizeTag(old.tag)] : [];
      delete old.tag;
      if (!Array.isArray(old.types)) old.types = old.type ? [old.type] : [];
      delete old.type;
      // Older drafts kept links as text, one per line, and a minimum in views.
      if (typeof old.sourceLinks === "string") old.sourceLinks = toLinks(old.sourceLinks);
      if (typeof old.referenceLinks === "string") old.referenceLinks = toLinks(old.referenceLinks);
      if (old.minPayout === undefined && old.minViews !== undefined) {
        const rate = parseAmountCents(old.rate ?? "") ?? 0;
        const views = parseViews(old.minViews) ?? 0;
        old.minPayout = (Math.ceil((rate * views) / 1000) / 100).toFixed(2);
      }
      delete old.minViews;
      // Fields added since the draft was saved start empty, so every reader gets a whole draft.
      s.draft = { ...EMPTY_DRAFT, ...old };
    }
    return all;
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

/** Saves (or, with null, forgets) one draft. False when the browser refused (blocked or full):
 * the wizard still works in memory. */
export function storeDraft(id: string, saved: SavedDraft | null): boolean {
  try {
    const all = parseDrafts(localStorage.getItem(DRAFTS_KEY));
    if (saved) all[id] = saved;
    else delete all[id];
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false;
  }
}

export const NAME_MAX = 60;
export const BRIEF_MIN = 20;
export const BRIEF_MAX = 600;
export const RULES_MAX = 10;
/** Rates per 1,000 views a brand can set: $0.10 to $50. */
export const MIN_RATE_CENTS = 10;
export const MAX_RATE_CENTS = 5_000;
/** The min payout a brand can set: $1 to $20 (PRODUCT.md 2026-12-03). The brand picks it;
 * a higher threshold invites fewer creators. */
export const MIN_PAYOUT_FLOOR_CENTS = 100;
export const MIN_PAYOUT_CEILING_CENTS = 2_000;
export const MAX_POSTS_LIMIT = 100;
export const MAX_TAGS = 10;

/** The money fields that lock once a campaign is live (PRODUCT.md 2026-12-03). */
export const MONEY_FIELDS = ["rate", "minPayout", "maxPerClip", "maxPerCreator", "maxPosts"] as const;

/** The draft id used to edit an existing campaign: one per campaign, so leaving and coming back resumes it. */
export const editDraftId = (campaignId: string) => `edit-${campaignId}`;

const centsToDollars = (cents: number) => (cents / 100).toFixed(2).replace(/\.00$/, "");

/** A draft filled in from an existing campaign, for Edit (design review 3C). */
export function draftFromCampaign(
  c: Campaign,
  extra: { category: string; tags: string[]; links: LinkItem[]; live: boolean },
): CampaignDraft {
  const rate = c.rates.tiktok;
  return {
    ...EMPTY_DRAFT,
    name: c.title,
    types: c.types,
    category: extra.category,
    brief: c.brief,
    rules: c.rules.join("\n"),
    tags: extra.tags,
    thumbnail: c.banner.image ?? "",
    sourceLinks: extra.links.slice(0, 1),
    referenceLinks: extra.links,
    rate: rate ? centsToDollars(rate.rateCents) : EMPTY_DRAFT.rate,
    minPayout: rate ? centsToDollars(rate.minPayoutCents) : "",
    maxPerClip: rate ? centsToDollars(rate.maxPerClipCents) : EMPTY_DRAFT.maxPerClip,
    maxPerCreator: c.maxPerCreatorCents > 0 ? centsToDollars(c.maxPerCreatorCents) : "",
    editOf: c.id,
    moneyLocked: extra.live,
  };
}

/** A tag as creators must type it: no spaces, and a bare word becomes a #hashtag. */
export function normalizeTag(raw: string): string {
  const t = raw.trim().replace(/\s+/g, "");
  return t === "" || t.startsWith("@") || t.startsWith("#") ? t : `#${t}`;
}
/** One @handle or #hashtag: letters, numbers, _ and . (TikTok's own rules), 2 to 30 long. */
export const isTag = (t: string) => /^[@#][\p{L}\p{N}_.]{2,30}$/u.test(t);

/** A link the brand gave creators, with a name for links we don't recognise. */
export type LinkItem = { url: string; label: string };
const toLinks = (text: string): LinkItem[] => lines(text).map((url) => ({ url, label: "" }));
/** The links that have something typed in. */
export const filledLinks = (links: LinkItem[]) => links.filter((l) => l.url.trim() !== "");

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
  types: CampaignType[]; // what creators make, one or more
  category: string;
  brief: string;
  sourceLinks: LinkItem[]; // Clipping: the videos creators cut from
  banner: number; // index into BANNER_PRESETS: the colours shown when there's no thumbnail
  thumbnail: string; // 16:9 JPEG data URL, required (kept on the device until E2 stores files)
  rules: string; // one per line
  tags: string[]; // @handles and #hashtags creators put in the caption
  soundUrl: string;
  referenceLinks: LinkItem[]; // at least one: docs, drives, examples
  rate: string; // dollars per 1,000 views
  minPayout: string; // dollars: a clip earns nothing until its views are worth this
  maxPerClip: string; // dollars
  maxPerCreator: string; // dollars, empty = no limit
  maxPosts: string; // clips one creator can submit, empty = no limit
  productInfo: string; // UGC: what creators should show about the product
  logoUrl: string; // Logo: a link to the logo file
  linkInBio: boolean; // creators add the brand's link to their bio (checked at review)
  startDate: string; // yyyy-mm-dd, empty = as soon as funded
  endDate: string; // yyyy-mm-dd, empty = until the budget is spent
  /** Editing an existing campaign (its id), not starting a new one; "" for a new campaign. */
  editOf: string;
  /** Money terms are locked: the campaign is live (PRODUCT.md 2026-12-03). */
  moneyLocked: boolean;
};

export const EMPTY_DRAFT: CampaignDraft = {
  name: "",
  types: [],
  category: "",
  brief: "",
  sourceLinks: [],
  banner: 0,
  thumbnail: "",
  rules: "",
  tags: [],
  soundUrl: "",
  referenceLinks: [],
  rate: "0.75", // pre-fill for Nigerian brands starting out (PRODUCT.md 2026-12-03)
  minPayout: "", // the brand chooses; no pre-filled default
  maxPerClip: "50",
  maxPerCreator: "",
  maxPosts: "",
  productInfo: "",
  logoUrl: "",
  linkInBio: false,
  startDate: "",
  endDate: "",
  editOf: "",
  moneyLocked: false,
};

export const isEmptyDraft = (d: CampaignDraft) => JSON.stringify({ ...EMPTY_DRAFT, ...d }) === JSON.stringify(EMPTY_DRAFT);

/** The most recently touched unfinished draft other than `except`, to offer "Continue". */
export function latestDraft(all: Record<string, SavedDraft>, except?: string): { id: string; saved: SavedDraft } | null {
  const found = Object.entries(all)
    .filter(([id, s]) => id !== except && !isEmptyDraft(s.draft) && !s.draft.editOf)
    .sort((a, b) => b[1].updatedAt.localeCompare(a[1].updatedAt))[0];
  return found ? { id: found[0], saved: found[1] } : null;
}

export type DraftStep = "basics" | "brief" | "earn" | "review";
export const DRAFT_STEPS: { id: DraftStep; label: string }[] = [
  { id: "basics", label: "The basics" },
  { id: "brief", label: "Brief and rules" },
  { id: "earn", label: "What creators earn" },
  { id: "review", label: "Review" },
];

/** A saved step back as a step id (old drafts saved an index of a different step list). */
export const savedStep = (step: DraftStep | number | undefined): DraftStep =>
  typeof step === "string" && DRAFT_STEPS.some((s) => s.id === step) ? step : "basics";

/** Which step each field is on, so Review can send the brand back to fix it. */
export const FIELD_STEP: Record<keyof CampaignDraft, DraftStep> = {
  name: "basics",
  types: "basics",
  category: "basics",
  banner: "basics",
  thumbnail: "basics",
  brief: "brief",
  sourceLinks: "brief",
  productInfo: "brief",
  logoUrl: "brief",
  linkInBio: "brief",
  rules: "brief",
  tags: "brief",
  soundUrl: "brief",
  referenceLinks: "brief",
  rate: "earn",
  minPayout: "earn",
  maxPerClip: "earn",
  maxPerCreator: "earn",
  maxPosts: "earn",
  startDate: "earn",
  endDate: "earn",
  editOf: "basics",
  moneyLocked: "earn",
};

/** The field each type makes required in step 2 (wizard plan, decision 3). */
export const TYPE_FIELD = {
  clipping: "sourceLinks",
  ugc: "productInfo",
  sound: "soundUrl",
  logo: "logoUrl",
} as const satisfies Record<CampaignType, keyof CampaignDraft>;
export type TypeField = (typeof TYPE_FIELD)[CampaignType];
const TYPE_ORDER: CampaignType[] = ["clipping", "ugc", "sound", "logo"];

/** The fields the picked types make required, in the order step 2 shows them. */
export const requiredFields = (d: CampaignDraft): TypeField[] => TYPE_ORDER.filter((t) => d.types.includes(t)).map((t) => TYPE_FIELD[t]);

/** The campaign's artwork: its thumbnail when there is one, over its colours. */
export function draftBanner(d: CampaignDraft): Campaign["banner"] {
  const colours = BANNER_PRESETS[d.banner] ?? BANNER_PRESETS[0];
  return d.thumbnail ? { ...colours, image: d.thumbnail } : { ...colours };
}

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
    minPayoutCents: parseAmountCents(d.minPayout),
    maxPerClipCents: parseAmountCents(d.maxPerClip),
    maxPerCreatorCents: d.maxPerCreator.trim() === "" ? null : parseAmountCents(d.maxPerCreator),
    maxPosts: d.maxPosts.trim() === "" ? null : parseViews(d.maxPosts),
  };
}

/** The views a clip needs to be worth `cents` at a rate (rounded up). */
export function viewsFor(cents: number, rateCents: number): number {
  if (rateCents <= 0) return 0;
  return Math.ceil((cents * 1000) / rateCents);
}

/** Roughly how many verified views a budget buys at a rate (before any clip hits its cap). */
export function estimateViews(budgetCents: number, rateCents: number): number {
  if (rateCents <= 0) return 0;
  return Math.floor((budgetCents * 1000) / rateCents);
}


export type DraftErrors = Partial<Record<keyof CampaignDraft, string>>;

/** The smallest budget Fund accepts for this draft: the minimum, and never less than one clip's
 * or one creator's cap (the budget is chosen at Fund, PRODUCT.md 2026-12-02). */
export function minBudgetCentsFor(d: CampaignDraft): number {
  const t = draftTerms(d);
  return Math.max(MIN_CAMPAIGN_BUDGET_CENTS, t.maxPerClipCents ?? 0, t.maxPerCreatorCents ?? 0);
}

/** What blocks a step. `today` is yyyy-mm-dd in the launch time zone. Review checks everything. */
export function draftErrors(d: CampaignDraft, step: DraftStep, today: string): DraftErrors {
  const e: DraftErrors = {};
  const check = (s: DraftStep) => step === s || step === "review";

  if (check("basics")) {
    if (d.name.trim().length < 3) e.name = "Add a name (3+ characters).";
    if (d.types.length === 0) e.types = "Pick what creators make.";
    // New campaigns need one; an existing campaign being edited keeps the artwork it has.
    if (d.thumbnail === "" && !d.editOf) e.thumbnail = "Add a thumbnail.";
    if (d.category === "") e.category = "Choose a category.";
  }

  if (check("brief")) {
    if (d.brief.trim().length < BRIEF_MIN) e.brief = `Tell creators what to make (${BRIEF_MIN}+ characters).`;
    const required = requiredFields(d);
    if (required.includes("sourceLinks") && filledLinks(d.sourceLinks).length === 0) e.sourceLinks = "Add a link to your videos.";
    if (required.includes("productInfo") && d.productInfo.trim().length < 10) e.productInfo = "Say what to show about the product.";
    if (required.includes("soundUrl") && d.soundUrl.trim() === "") e.soundUrl = "Paste the TikTok sound creators must use.";
    if (required.includes("logoUrl") && d.logoUrl.trim() === "") e.logoUrl = "Add a link to your logo.";
    if (!e.sourceLinks && filledLinks(d.sourceLinks).some((l) => !isUrl(l.url.trim()))) e.sourceLinks = "Each link must start with https://";
    if (!e.logoUrl && d.logoUrl.trim() !== "" && !isUrl(d.logoUrl.trim())) e.logoUrl = "Paste a web link to the file.";
    if (lines(d.rules).length > RULES_MAX) e.rules = `Keep it to ${RULES_MAX} rules or fewer.`;
    if (d.tags.some((t) => !isTag(t))) e.tags = "Use @handles or #hashtags: letters and numbers only.";
    else if (d.tags.length > MAX_TAGS) e.tags = `Keep it to ${MAX_TAGS} tags or fewer.`;
    if (!e.soundUrl && d.soundUrl.trim() !== "" && !isTikTokUrl(d.soundUrl.trim())) e.soundUrl = "Paste the sound's TikTok link.";
    if (filledLinks(d.referenceLinks).length === 0) e.referenceLinks = "Add at least one link for creators.";
    else if (filledLinks(d.referenceLinks).some((l) => !isUrl(l.url.trim()))) e.referenceLinks = "Each link must start with https://";
  }

  if (check("earn")) {
    const t = draftTerms(d);
    if (t.rateCents === null) e.rate = "Enter a rate like 1.50.";
    else if (t.rateCents < MIN_RATE_CENTS || t.rateCents > MAX_RATE_CENTS) e.rate = "Pick a rate from $0.10 to $50.";

    if (t.maxPerClipCents === null) e.maxPerClip = "Enter an amount like 100.";

    if (t.minPayoutCents === null) e.minPayout = "Enter an amount from $1 to $20.";
    else if (t.minPayoutCents < MIN_PAYOUT_FLOOR_CENTS || t.minPayoutCents > MIN_PAYOUT_CEILING_CENTS) e.minPayout = "Pick from $1 to $20.";
    else if (t.maxPerClipCents !== null && t.minPayoutCents >= t.maxPerClipCents) e.minPayout = "Make it less than the max payout.";

    if (t.maxPosts !== null || d.maxPosts.trim() !== "") {
      if (t.maxPosts === null || t.maxPosts < 1 || t.maxPosts > MAX_POSTS_LIMIT) e.maxPosts = `Enter 1 to ${MAX_POSTS_LIMIT}, or leave it empty.`;
    }

    if (d.maxPerCreator.trim() !== "") {
      if (t.maxPerCreatorCents === null) e.maxPerCreator = "Enter an amount, or leave it empty.";
      else if (t.maxPerClipCents !== null && t.maxPerCreatorCents < t.maxPerClipCents) e.maxPerCreator = "Make it at least the cap per clip.";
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
    types: d.types.length > 0 ? TYPE_ORDER.filter((t) => d.types.includes(t)) : ["clipping"],
    platforms: ["tiktok"],
    state: "active",
    rates: {
      tiktok: {
        rateCents,
        minPayoutCents: t.minPayoutCents ?? 0,
        maxPerClipCents: t.maxPerClipCents ?? 0,
      },
    },
    budgetCents: 0, // chosen at Fund
    spentCents: 0,
    creators: 0,
    maxPerCreatorCents: t.maxPerCreatorCents ?? 0,
    launchedAt: now,
    fastReview: false,
    banner: draftBanner(d),
    rules: [
      ...lines(d.rules),
      ...(d.tags.length > 0 ? [`Put ${d.tags.join(" ")} in the caption`] : []),
      ...(d.linkInBio ? ["Add our link to your bio while the clip is up"] : []),
    ],
    referenceFiles: filledLinks(d.referenceLinks).length,
    joined: false,
  };
}

/** False when the browser blocks storage (some private windows): the draft then lives only in this page. */
export function storageWorks(): boolean {
  try {
    localStorage.setItem("clippifi:probe", "1");
    localStorage.removeItem("clippifi:probe");
    return true;
  } catch {
    return false;
  }
}

// Ids the wizard made in this tab, so a fresh, still-empty form isn't mistaken for a draft link
// from another device ("That draft isn't on this device").
const FRESH_KEY = "clippifi:wizard:fresh";
export function markFreshDraft(id: string) {
  try {
    const ids = JSON.parse(sessionStorage.getItem(FRESH_KEY) ?? "[]") as string[];
    sessionStorage.setItem(FRESH_KEY, JSON.stringify([...ids.slice(-19), id]));
  } catch {}
}
export function isFreshDraft(id: string): boolean {
  try {
    return (JSON.parse(sessionStorage.getItem(FRESH_KEY) ?? "[]") as string[]).includes(id);
  } catch {
    return true; // storage blocked: assume it's the form just opened
  }
}
