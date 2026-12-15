// The brand Review page's words, worked out in one place so the cards, the drawer and the tests
// agree (plan: private-docs/docs/designs/review-inbox.md).

import { formatUSD } from "@/lib/format";

const MINUTE = 60_000;

/** Brands have 72 hours to decide once a clip starts earning; nothing is approved automatically.
 * The brand always makes the final decision. After 7 days the creator can escalate: Clippifi checks the clip
 * against the brief and pushes the brand to decide, and the campaign stops taking new clips until it does
 * (PRODUCT.md, 2026-12-01). */
export const REVIEW_DEADLINE_HOURS = 72;
export const ESCALATE_AFTER_DAYS = 7;

export type TimeLeft =
  | { state: "open"; minutes: number; label: string; tone: "secondary" | "warning" }
  | { state: "overdue"; minutes: number; label: string; tone: "destructive" };

/**
 * The brand's review deadline: "28h left" (amber under 12 hours, "Under 1h left" at the end),
 * then "Overdue" ("Overdue 2d" after a day). Nothing is ever approved automatically.
 */
export function timeLeft(dueAt: Date, now: Date): TimeLeft {
  const minutes = Math.floor((dueAt.getTime() - now.getTime()) / MINUTE);
  if (minutes <= 0) {
    const days = Math.floor(-minutes / 1440);
    return { state: "overdue", minutes: -minutes, label: days >= 1 ? `Overdue ${days}d` : "Overdue", tone: "destructive" };
  }
  if (minutes < 60) return { state: "open", minutes, label: "Under 1h left", tone: "warning" };
  const hours = Math.floor(minutes / 60);
  return { state: "open", minutes, label: `${hours}h left`, tone: hours < 12 ? "warning" : "secondary" };
}

/**
 * Engagement rate: likes, comments and shares per view, as "7.2%" (one decimal; "–" before any
 * views). Shown neutral: whether it's suspicious is our checks' job, not the number's colour.
 */
export function engagementRate(c: { views: number; likes: number; comments: number; shares: number }): string {
  if (c.views <= 0) return "–";
  return `${(((c.likes + c.comments + c.shares) / c.views) * 100).toFixed(1)}%`;
}

export type ReviewWarning = "views_spike" | "low_engagement";

const WARNING_TEXT: Record<ReviewWarning, string> = {
  views_spike: "Views jumped suddenly. We're checking.",
  low_engagement: "Few likes for the views. We're checking.",
};

/** Each check we ran, in plain words, and the one-line summary the card shows. */
export function reviewChecks(c: { creatorName: string; postedToSubmitMinutes: number; warning?: ReviewWarning }) {
  const items = [
    { ok: true, text: `Posted from ${c.creatorName}'s linked TikTok` },
    { ok: true, text: `Submitted ${c.postedToSubmitMinutes} minute${c.postedToSubmitMinutes === 1 ? "" : "s"} after posting` },
    { ok: true, text: "Not used in another campaign" },
    // v1 only watches our own 6-hourly view counts, so it can spot sudden jumps, not every bought
    // view: say exactly that, never "views look real" (a third-party check comes later).
    { ok: !c.warning, text: c.warning ? WARNING_TEXT[c.warning] : "No unusual view jumps" },
  ];
  const warnings = items.filter((i) => !i.ok).length;
  const summary =
    warnings === 0
      ? "All checks passed"
      : `1 warning: ${c.warning === "views_spike" ? "views jumped suddenly" : "few likes for the views"}`;
  return { items, summary, clean: warnings === 0 };
}

export const SOMETHING_ELSE = "Something else";

/** Whether a rejection can be sent, and what the confirm button says while it can't. */
export function rejectReady(picked: string[], note: string): { ok: true } | { ok: false; label: string } {
  if (picked.length === 0) return { ok: false, label: "Pick a rule" };
  if (picked.includes(SOMETHING_ELSE) && note.trim() === "") return { ok: false, label: "Add a note" };
  return { ok: true };
}

/** What the creator reads: "Missed: Tag @studionine, Under 60 seconds", then the note. */
export function rejectionText(picked: string[], note?: string): string {
  const rules = picked.filter((r) => r !== SOMETHING_ELSE);
  const missed = rules.length > 0 ? `Missed: ${rules.join(", ")}` : "";
  return [missed, note?.trim()].filter(Boolean).join(". ");
}

/** The line under "All caught up": what the brand did on this visit. */
export function visitSummary(approved: { count: number; cents: number }, rejected: number): string | null {
  if (approved.count === 0 && rejected === 0) return null;
  const parts: string[] = [];
  if (approved.count > 0) {
    parts.push(`approved ${approved.count} clip${approved.count === 1 ? "" : "s"} (${formatUSD(approved.cents)} so far)`);
  }
  if (rejected > 0) parts.push(`rejected ${approved.count > 0 ? rejected : `${rejected} clip${rejected === 1 ? "" : "s"}`}`);
  return `You ${parts.join(" and ")}.`;
}

/** SAMPLE: a 7-day round plus the 3-day hold; the engine knows each round. Approved money settles after it. */
export const SETTLES_AFTER_DAYS = 10;

/**
 * What blocking a creator does to their clips here: waiting clips get rejected, and approved clips
 * not yet settled are taken back (that money returns to the budget). Settled money is never touched.
 */
export function blockImpact(clips: { handle: string; status: string; decidedAt?: string | null; soFarCents: number }[], handle: string, now: Date) {
  const theirs = clips.filter((c) => c.handle === handle);
  const unsettled = theirs.filter((c) => c.status === "approved" && !!c.decidedAt && now.getTime() - new Date(c.decidedAt).getTime() <= SETTLES_AFTER_DAYS * 86_400_000);
  return {
    waiting: theirs.filter((c) => c.status === "pending").length,
    approved: { count: unsettled.length, cents: unsettled.reduce((t, c) => t + c.soFarCents, 0) },
  };
}
