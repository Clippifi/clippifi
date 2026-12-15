"use client";

import Link from "next/link";
import { toast } from "sonner";
import { Progress } from "@/components/animate-ui/components/radix/progress";
import { BrandMark } from "@/components/app/campaign-card";
import { ClipStatusChip } from "@/components/app/clip-status-chip";
import { TikTokIcon, InstagramIcon, YouTubeIcon } from "@/components/app/platform-icons";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { CheckCircle, ChevronRight, ErrorCircle, Play, Timer, Warning } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { creatorRateFor, viewsToCap } from "@/lib/campaign-math";
import { CLIP_STATUS } from "@/lib/clip-status";
import { formatAge, formatCompact, formatCount, formatDay, formatUSD, viewsToMinimum } from "@/lib/format";
import { getSampleCampaign, type Clip, type EarningRound } from "@/lib/sample-data";
import { cn } from "@/lib/utils";

export const PLATFORM_ICON = { tiktok: TikTokIcon, instagram: InstagramIcon, youtube: YouTubeIcon } as const;
const PLATFORM_NAME = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube" } as const;

/** A clip's cover (sample: its colour), with the platform badge and a play mark. */
export function ClipCover({ clip, className, children }: { clip: Clip; className?: string; children?: React.ReactNode }) {
  return (
    <span
      className={cn("relative flex shrink-0 items-center justify-center overflow-hidden text-white", className)}
      style={{ backgroundImage: `linear-gradient(160deg, hsl(${clip.coverHue} 55% 45%), hsl(${clip.coverHue + 40} 60% 20%))` }}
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
const NEEDS_ACTION = new Set(["reconnect_tiktok", "clip_not_found", "rejected"]);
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
  const sampleClip = () => toast("Sample clip", { description: "Real clips play right here, in TikTok's own player." });

  return (
    <ResponsiveDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title="Clip details"
      closeButton
      footer={
        <Link href={`/c/campaigns/${clip.campaignId}`} className="flex items-center gap-1 text-small font-medium text-muted underline-offset-4 hover:text-foreground hover:underline">
          View campaign
          <ChevronRight className="size-4" />
        </Link>
      }
    >
      {/* The clip: cover, brand and campaign, title, status, platform and age. */}
      <div className="flex gap-3">
        <button type="button" onClick={sampleClip} aria-label="Play clip" className="shrink-0 rounded-thumb outline-none focus-visible:ring-2 focus-visible:ring-focus/50">
          <ClipCover clip={clip} className="aspect-[9/16] w-16 rounded-thumb">
            <Play className="size-5 opacity-90" />
          </ClipCover>
        </button>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="flex min-w-0 items-center gap-1.5 text-caption text-muted">
            {campaign && <BrandMark hue={campaign.brand.hue} className="size-4 shrink-0" />}
            <span className="truncate">
              <span className="font-medium text-foreground">{campaign?.brand.name}</span>
              {campaign && ` · ${campaign.title}`}
            </span>
          </p>
          <p className="line-clamp-2 text-body font-medium">{clip.title}</p>
          <div className="mt-auto flex flex-wrap items-center gap-2 text-caption text-muted">
            <ClipStatusChip status={clip.status} />
            <span className="flex items-center gap-1">
              <Icon className="size-3.5" />
              {PLATFORM_NAME[clip.platform]} · posted {formatAge(clip.postedAt, now)} ago
            </span>
          </div>
        </div>
      </div>

      {/* How it's paid: views toward the max, the minimum, the terms and one plain sentence. */}
      {terms && (
        <section aria-label="How you're paid" className="flex flex-col gap-3 rounded-inner border border-separator p-4">
          <div className="flex flex-col gap-2">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-small tabular-nums">
              <span>
                <span className="text-subhead font-semibold">{formatCount(clip.views)}</span> <span className="text-muted">views</span>
              </span>
              <span className="text-muted">Max payout at {formatCompact(capViews)} views</span>
            </p>
            <Progress tone="brand" value={capViews > 0 ? Math.min(100, (clip.views / capViews) * 100) : 0} aria-label="Views toward the max payout" />
            <p className={cn("text-small", passed ? "text-success-soft-foreground" : "text-muted")}>
              {passed
                ? `Passed the ${formatUSD(terms.minPayoutCents)} minimum at ${formatCount(minViews)} views`
                : `${formatCount(minViews - clip.views)} more views to reach the ${formatUSD(terms.minPayoutCents)} minimum`}
            </p>
          </div>
          <dl className="grid grid-cols-3 divide-x divide-separator rounded-inner bg-surface-secondary py-2.5">
            <Term label="Per 1,000 views" value={formatUSD(terms.rateCents)} />
            <Term label="Min payout" value={formatUSD(terms.minPayoutCents)} />
            <Term label="Max payout" value={formatUSD(terms.maxPerClipCents)} />
          </dl>
          <p className="text-small text-muted">
            Once approved, this clip earns {formatUSD(terms.rateCents)} per 1,000 views. Payouts start at {formatCount(minViews)} views, then every view counts, up to{" "}
            {formatCount(capViews)} views.
          </p>
        </section>
      )}

      {/* What it has earned, its round and when that money unlocks. */}
      <section aria-label="Earnings" className="flex flex-col gap-2 rounded-inner bg-surface-secondary p-4">
        {clip.earnedCents > 0 ? (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-small text-muted">{waiting ? "Earned so far, waiting for approval" : "Earned so far"}</span>
              <span className="text-subhead font-semibold tabular-nums">{formatUSD(clip.earnedCents)}</span>
            </div>
            {current && (
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-small">
                <span className="text-muted tabular-nums">
                  Round {current.index} · {span(current)}
                </span>
                <span className="flex items-center gap-2">
                  {current.state === "settled" ? (
                    <span className="text-muted">Unlocked {formatDay(current.availableOn, "UTC")}</span>
                  ) : current.state === "waiting" || current.state === "reversed" ? (
                    <RoundStatePill round={current} now={now} />
                  ) : (
                    <span className="font-medium">Unlocks {formatDay(current.availableOn, "UTC")}</span>
                  )}
                </span>
              </div>
            )}
          </>
        ) : (
          <p className="text-small text-muted">
            {ENDED_UNPAID.has(clip.status) ? "This clip didn't earn anything." : "Your earnings for this clip will show here once it starts paying out."}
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

      {/* The rules that apply to this clip. */}
      <section aria-label="Rules" className="flex flex-col gap-2">
        <h3 className="text-small font-medium text-muted">Rules</h3>
        <ul className="flex flex-col gap-1.5 text-small">
          {(campaign?.rules ?? []).map((rule) => (
            <li key={rule} className="flex items-start gap-2">
              <CheckCircle className="mt-0.5 size-4 shrink-0 text-muted" />
              {rule}
            </li>
          ))}
          <li className="flex items-start gap-2">
            <CheckCircle className="mt-0.5 size-4 shrink-0 text-muted" />
            Keep the clip public until {formatDay(clip.keepLiveUntil, "UTC")}
          </li>
        </ul>
      </section>
    </ResponsiveDialog>
  );
}

function Term({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center px-2 text-center">
      <dd className="text-body font-semibold tabular-nums">{value}</dd>
      <dt className="order-first text-caption text-muted">{label}</dt>
    </div>
  );
}
