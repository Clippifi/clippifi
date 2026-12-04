import type { CampaignDraft, LinkItem } from "@/lib/campaign-draft";
import type { Campaign, CampaignState } from "@/lib/sample-data";

// SAMPLE (until the engine, E2): what a brand changes on a campaign, kept on this device so both
// sides of the app show the same campaign — the brand's page and the page creators see. The
// engine replaces this with one stored campaign; nothing here reaches another device.

/** The brand page's state for a campaign (pause, end, refund), saved by brand-campaign-page. */
export const campaignStateKey = (id: string) => `clippifi:campaign-state:${id}`;
/** Saved edits of a live campaign (Edit → Save changes). */
export const campaignEditsKey = (id: string) => `clippifi:campaign-edits:${id}`;

export type CampaignEdits = {
  title: string;
  brief: string;
  types: Campaign["types"];
  rules: string[];
  tags: string[];
  links: LinkItem[];
  thumbnail: string;
};

const lines = (text: string) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

export function editsFromDraft(d: CampaignDraft): CampaignEdits {
  return {
    title: d.name.trim(),
    brief: d.brief.trim(),
    types: d.types,
    rules: lines(d.rules),
    tags: d.tags,
    links: d.referenceLinks.filter((l) => l.url.trim()),
    thumbnail: d.thumbnail,
  };
}

/** The campaign with the brand's saved edits on top. Money terms never change here (locked once live). */
export function applyEdits(c: Campaign, e: CampaignEdits | null): Campaign {
  if (!e) return c;
  return {
    ...c,
    title: e.title || c.title,
    brief: e.brief || c.brief,
    types: e.types.length > 0 ? e.types : c.types,
    rules: e.rules.length > 0 ? e.rules : c.rules,
    referenceFiles: e.links.length,
    banner: e.thumbnail ? { ...c.banner, image: e.thumbnail } : c.banner,
  };
}

/** What creators see when the brand pauses or ends a campaign. */
export function creatorStateFor(brandState: string | null): CampaignState | null {
  if (brandState === "paused") return "submissions_paused";
  if (brandState === "ending" || brandState === "refunding" || brandState === "ended") return "ended";
  if (brandState === "out_of_budget") return "budget_exhausted";
  return null;
}

/** Saved edits, read once outside React (the wizard filling an Edit draft). */
export function readSavedEdits(id: string): CampaignEdits | null {
  try {
    const raw = localStorage.getItem(campaignEditsKey(id));
    return raw ? (JSON.parse(raw) as CampaignEdits) : null;
  } catch {
    return null;
  }
}
