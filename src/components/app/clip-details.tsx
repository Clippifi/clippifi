"use client";

import Link from "next/link";
import { toast } from "sonner";
import { Progress } from "@/components/animate-ui/components/radix/progress";
import { ClipStatusChip } from "@/components/app/clip-status-chip";
import { TikTokIcon, InstagramIcon, YouTubeIcon } from "@/components/app/platform-icons";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { ArrowRight, Check, CheckCircle, ErrorCircle, Globe, Timer, Warning } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { creatorRateFor, viewsToCap } from "@/lib/campaign-math";
import { CLIP_STATUS } from "@/lib/clip-status";
import { formatAge, formatCompact, formatCount, formatDay, formatUSD, viewsToMinimum } from "@/lib/format";
import { getSampleCampaign, type Clip, type EarningRound } from "@/lib/sample-data";
import { cn } from "@/lib/utils";
import { clipCoverStyle } from "@/lib/clip-cover";

export const PLATFORM_ICON = { tiktok: TikTokIcon, instagram: InstagramIcon, youtube: YouTubeIcon } as const;
const PLATFORM_NAME = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" } as const;

/** A clip's cover (sample: its colour), with the platform badge and a play mark. */
export function ClipCover({ clip, className, children }: { clip: Clip; className?: string; children?: React.ReactNode }) {
  return (
    <span
      className={cn("relative flex shrink-0 items-center justify-center overflow-hidden text-white", className)}
      style={clipCoverStyle(clip.coverHue, "linear-gradient(rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.2))")}
    >
      {children}
    </span>
  );
}

/** A payout round's state as a pill. `withDate` adds the unlock day for rounds still counting. */
export function RoundStatePill({ round, now, withDate = true }: { round: EarningRound; now: Date; withDate?: boolean }) {
  if (round.state === "settled") {
    return (
      <Badge variant="success">
        <CheckCircle /> Available
      </Badge>
    );
  }
  if (round.state === "waiting") {
    return (
      <Badge variant="warning">
        <Timer /> {round.blockedReason ?? "Waiting"}
      </Badge>
    );
  }
  if (round.state === "reversed") {
    return (
      <Badge variant="destructive">
        <ErrorCircle /> Reversed
      </Badge>
    );
  }
  const counting = round.state === "accruing" && round.endsAt.getTime() > now.getTime();
  return (
    <Badge variant={counting ? "info" : "secondary"}>
      <Timer /> {counting ? "Counting" : "Unlocking"}
      {withDate && ` · ${formatDay(round.availableOn, "UTC")}`}
    </Badge>
  );
}

const span = (r: EarningRound) => `${formatDay(r.startsAt, "UTC").replace(/^\w+ /, "")} – ${formatDay(r.endsAt, "UTC").replace(/^\w+ /, "")}`;
// Rejected needs nothing from you (the earnings box already says it didn't earn).
const NEEDS_ACTION = new Set(["reconnect_tiktok", "clip_not_found"]);
const ENDED_UNPAID = new Set(["rejected", "removed_early", "finished"]);

/**
 * Clip details (Submissions and Earnings): the clip, how it's paid (terms, progress to the
 * minimum and the max), what it has earned and when that unlocks, anything it needs from you,
 * and the rules that apply. Only fields that exist are shown: never an empty box.
 */
export function ClipDetails({ clip, rounds, now, onClose }: { clip: Clip; rounds: EarningRound[]; now: Date; onClose: () => void }) {
  const status = CLIP_STATUS[clip.status];
  const campaign = getSampleCampaign(clip.campaignId);
  const Icon = PLATFORM_ICON[clip.platform];
  // The creator's own take-home terms for this platform, fixed when the clip was sent.
  const terms = campaign ? creatorRateFor(campaign, clip.platform) : undefined;
  const minViews = terms ? viewsToMinimum(terms.minPayoutCents, terms.rateCents) : 0;
  const capViews = terms ? viewsToCap(terms) : 0;
  const passed = clip.views >= minViews;
  const theirs = rounds.filter((r) => r.clipId === clip.id).sort((a, b) => b.index - a.index);
  const current = theirs.find((r) => r.state !== "settled") ?? theirs[0];
  const waiting = clip.status === "in_review";
  const needsAction = NEEDS_ACTION.has(clip.status);

  return (
    <ResponsiveDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title="Clip details"
      closeButton
      wide
      footer={
        <Link href={`/c/campaigns/${clip.campaignId}`} className="flex items-center gap-1 text-small font-medium text-muted hover:text-foreground transition-colors">
          View campaign
          <ArrowRight className="size-4" />
        </Link>
      }
    >
      {/* The clip: cover, brand and campaign, title, then status, platform logo and age. */}
      <div className="flex gap-3">
        <ClipCover clip={clip} className="aspect-[3/4] w-16 rounded-thumb" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="truncate text-small text-muted">
            {campaign?.brand.name}
            {campaign && ` · ${campaign.title}`}
          </p>
          <p className="line-clamp-2 text-body font-medium">{clip.title}</p>
          <div className="flex flex-wrap items-center gap-2 text-small text-muted">
            <ClipStatusChip status={clip.status} />
            <span className="flex items-center gap-1.5">
              <Icon className="size-4 text-foreground" aria-label={PLATFORM_NAME[clip.platform]} />
              {formatAge(clip.postedAt, now)} ago
            </span>
          </div>
        </div>
      </div>

      {/* Progress: views toward the max payout, the minimum, then the three terms. */}
      {terms && (
        <section aria-label="How you're paid" className="flex flex-col gap-3 rounded-inner border border-separator p-4">
          <div className="flex flex-col gap-2">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 tabular-nums">
              <span>
                <span className="text-subhead font-semibold">{formatCompact(clip.views)}</span> <span className="text-small text-muted">views</span>
              </span>
              <span className="text-small text-muted">Max payout at {formatCompact(capViews)} views</span>
            </p>
            <Progress tone="brand" value={capViews > 0 ? Math.min(100, (clip.views / capViews) * 100) : 0} aria-label="Views toward the max payout" />
            <p className={cn("flex items-center gap-1.5 text-small", passed ? "text-success-soft-foreground" : "text-muted")}>
              {passed && <Check className="size-4 shrink-0" />}
              {passed
                ? `Passed the ${formatUSD(terms.minPayoutCents)} minimum at ${formatCount(minViews)} views`
                : `${formatCount(minViews - clip.views)} more views to reach the ${formatUSD(terms.minPayoutCents)} minimum`}
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-3">
            <Term label="Per 1,000 views" value={formatUSD(terms.rateCents)} />
            <Term label="Min payout" value={formatUSD(terms.minPayoutCents)} />
            <Term label="Max payout" value={formatUSD(terms.maxPerClipCents)} />
          </dl>
        </section>
      )}

      {/* Earnings: earned so far, its round and dates, and when it unlocks. */}
      <section aria-label="Earnings" className="rounded-inner bg-surface-secondary p-4">
        {clip.earnedCents > 0 ? (
          <dl className="grid grid-cols-3 gap-3">
            <Term label={waiting ? "Earned, waiting for approval" : "Earned so far"} value={formatUSD(clip.earnedCents)} />
            {current && <Term label={span(current)} value={`Round ${current.index}`} />}
            {current && <Term label={unlockLabel(current)} value={unlockValue(current)} />}
          </dl>
        ) : (
          <p className="text-small text-muted">
            {clip.status === "rejected"
              ? "The brand didn't accept this clip, so it didn't earn anything."
              : ENDED_UNPAID.has(clip.status)
                ? "This clip didn't earn anything."
                : "Your earnings for this clip will show here once it starts paying out."}
          </p>
        )}
      </section>

      {/* Anything this clip needs from you, with the fix right here. */}
      {needsAction && (
        <section aria-label="Needs you" className="flex flex-col gap-3 rounded-inner border border-warning-soft p-4">
          <p className="flex items-start gap-2 text-small">
            <Warning className="mt-0.5 size-4 shrink-0 text-warning-soft-foreground" />
            {status.explanation}
          </p>
          {status.action && (
            <div className="flex justify-end">
              {clip.status === "reconnect_tiktok" ? (
                <Button variant="brand" size="sm" asChild>
                  <Link href="/c/connections">
                    <TikTokIcon />
                    {status.action}
                  </Link>
                </Button>
              ) : (
                // SAMPLE: the real check arrives with the engine (E4).
                <Button size="sm" onClick={() => toast("Sample screen", { description: "Clip checks arrive with the engine." })}>
                  {status.action}
                </Button>
              )}
            </div>
          )}
        </section>
      )}

      <p className="flex items-center gap-2 text-small text-muted">
        <Globe className="size-4 shrink-0" />
        Keep the clip public until {formatDay(clip.keepLiveUntil, "UTC")}
      </p>
    </ResponsiveDialog>
  );
}

/** When a round's money unlocks, or why it's held. */
const unlockValue = (r: EarningRound) =>
  r.state === "waiting" ? "On hold" : r.state === "reversed" ? "Won't be paid" : formatDay(r.availableOn, "UTC");
const unlockLabel = (r: EarningRound) =>
  r.state === "settled" ? "Unlocked" : r.state === "waiting" ? (r.blockedReason ?? "Waiting") : r.state === "reversed" ? "Reversed" : "Unlocks";

/** A number over its label, with a thin rule beside the label (terms and earnings rows). */
function Term({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col-reverse gap-1">
      <dt className="border-l border-separator pl-2.5 text-small leading-snug text-muted">{label}</dt>
      <dd className="text-subhead leading-snug font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
