import { ESCALATE_AFTER_DAYS, REVIEW_DEADLINE_HOURS } from "@/lib/review";

// What a clip's state is called, explained and coloured, everywhere: the creator and the
// brand see the same label (plan → Status labels). One table, so wording never drifts.

export const CLIP_STATUSES = [
  "in_review",
  "earning",
  "clip_not_found",
  "reconnect_tiktok",
  "under_review",
  "rejected",
  "removed_early",
  "finished",
] as const;

export type ClipStatus = (typeof CLIP_STATUSES)[number];

export type ClipStatusTone = "info" | "success" | "warning" | "danger" | "neutral";

export const CLIP_STATUS: Record<
  ClipStatus,
  { label: string; explanation: string; tone: ClipStatusTone; action?: string; actionRequired?: boolean }
> = {
  in_review: {
    label: "In review",
    explanation:
      `Earning has started. It's paid once the brand approves: brands have ${REVIEW_DEADLINE_HOURS} hours. Nothing is approved automatically. If they still haven't decided after ${ESCALATE_AFTER_DAYS} days, tell Clippifi: we check your clip and push the brand to decide.`,
    tone: "info",
  },
  earning: {
    label: "Earning",
    explanation: "Paid per 1,000 views.",
    tone: "success",
  },
  clip_not_found: {
    label: "Clip not found",
    explanation: "We can't see it on TikTok, so we've stopped counting its views. Make it public again to keep earning. Until then, the brand may reject it and keep money that hasn't been paid out.",
    tone: "danger",
    action: "Check my clip",
    actionRequired: true,
  },
  reconnect_tiktok: {
    label: "Reconnect TikTok",
    explanation: "Payouts wait until you reconnect your TikTok account.",
    tone: "warning",
    action: "Reconnect",
    actionRequired: true,
  },
  under_review: {
    label: "Being checked",
    explanation: "We're checking this clip. Nothing is lost yet.",
    tone: "warning",
  },
  rejected: {
    label: "Rejected",
    explanation: "The brand didn't accept this clip.",
    tone: "danger",
  },
  removed_early: {
    label: "Removed early",
    explanation: "Removed before payout. Unpaid earnings went back to the campaign.",
    tone: "neutral",
  },
  finished: {
    label: "Finished",
    explanation: "Tracking ended. Remaining payouts unlock on schedule.",
    tone: "neutral",
  },
};

// Why a submission was refused, in plain words (plan → Rejection codes).
export const REJECTION_MESSAGE = {
  post_age: "Posted more than 30 minutes before you submitted. Post a new clip and submit within 30 minutes.",
  duplicate_post: "This clip was already submitted.",
  unlinked_account: "Link the TikTok account that posted this clip.",
  oauth_required: "Link the TikTok account that posted this clip.",
  handle_reuse: "This TikTok account is linked to another Clippifi user.",
  not_a_member: "Join the campaign first.",
  campaign_not_active: "This campaign isn't taking clips right now.",
  unsupported_platform: "This campaign doesn't take clips from this platform.",
  removed_early: "The clip was removed before payout.",
} as const;

export type RejectionCode = keyof typeof REJECTION_MESSAGE;

/**
 * Brands have 72 hours to decide once a clip reaches the campaign's minimum views; nothing is
 * approved automatically (PRODUCT.md, 2026-11-27). The same clock the brand's Submissions page shows.
 */
export const BRAND_REVIEW_HOURS = REVIEW_DEADLINE_HOURS;

/** Whole hours left in the brand's review, rounded up; 0 once overdue; null before the minimum (no deadline yet). */
export function reviewHoursLeft(minimumReachedAt: Date | undefined, now: Date): number | null {
  if (!minimumReachedAt) return null;
  const left = minimumReachedAt.getTime() + BRAND_REVIEW_HOURS * 3_600_000 - now.getTime();
  return Math.max(0, Math.ceil(left / 3_600_000));
}
