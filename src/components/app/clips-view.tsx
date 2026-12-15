"use client";

import { FILTER_GAP } from "@/components/app/page-header";
import { PinnedToolbar } from "@/components/app/header-action";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BrandMark } from "@/components/app/campaign-card";
import { LoadingButton, LoadingImage, LoadingText } from "@/components/app/loadable";
import { ClipStatusChip } from "@/components/app/clip-status-chip";
import { EmptyState } from "@/components/app/empty-state";
import { InstagramIcon, TikTokIcon, YouTubeIcon } from "@/components/app/platform-icons";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { Clapperboard, Copy, Eye, Play } from "@/components/icons";
import { Progress } from "@/components/animate-ui/components/radix/progress";
import { Button } from "@/components/ui/button";
import { CLIP_STATUS, reviewHoursLeft, type ClipStatus } from "@/lib/clip-status";
import { formatAge, formatCompact, formatCount, formatDate, formatDay, formatUSD, viewsToMinimum } from "@/lib/format";
import { creatorRateFor, viewsToCap } from "@/lib/campaign-math";
import { getSampleCampaign, type Clip } from "@/lib/sample-data";
import { cn } from "@/lib/utils";

const PLATFORM_ICON = { tiktok: TikTokIcon, instagram: InstagramIcon, youtube: YouTubeIcon } as const;

const FILTERS = [
  { value: "all", label: "All", statuses: null },
  { value: "action", label: "To fix", statuses: ["clip_not_found", "reconnect_tiktok"] },
  { value: "earning", label: "Earning", statuses: ["earning"] },
  { value: "review", label: "Review", statuses: ["in_review", "under_review"] },
  { value: "ended", label: "Ended", statuses: ["finished", "rejected", "removed_early"] },
] as const satisfies readonly { value: string; label: string; statuses: readonly ClipStatus[] | null }[];

type Filter = (typeof FILTERS)[number]["value"];

const inFilter = (clip: Clip, filter: Filter) => {
  const { statuses } = FILTERS.find((f) => f.value === filter)!;
  return statuses === null || (statuses as readonly ClipStatus[]).includes(clip.status);
};

export function ClipsView({ clips, now }: { clips: Clip[]; now: Date }) {
  const [filter, setFilter] = useQueryState("show", parseAsStringLiteral(FILTERS.map((x) => x.value)).withDefault("all"));
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = clips.filter((c) => inFilter(c, filter));
  const open = clips.find((c) => c.id === openId);

  return (
    <div className={cn("flex flex-col", FILTER_GAP)}>

      {/* Pinned under the top bar so they're in reach down a long list. Phones: the filters
          scroll sideways and fade at the right edge, so it is clear there are more. */}
      <PinnedToolbar>
      <div className="no-scrollbar relative -mx-4 overflow-x-auto px-4 max-md:[mask-image:linear-gradient(to_right,black_calc(100%-48px),transparent)] md:mx-0 md:px-0">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList variant="segmented" aria-label="Filter clips">
            {FILTERS.map((f) => (
              <TabsTrigger key={f.value} value={f.value}>
                <LoadingText>{f.label}</LoadingText>
                <LoadingText data-count>{clips.filter((c) => inFilter(c, f.value)).length}</LoadingText>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      </PinnedToolbar>

      {shown.length === 0 ? (
        <div className="rounded-card bg-surface">
          <EmptyState icon={<Clapperboard />} title="Nothing here right now" description="Clips with this status will show up here." />
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(min(100%,380px),1fr))]">
          {shown.map((clip) => (
            <li key={clip.id} className="min-w-0">
              <ClipCard clip={clip} now={now} onOpen={() => setOpenId(clip.id)} />
            </li>
          ))}
        </ul>
      )}

      {open && <ClipSheet clip={open} now={now} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function ClipCover({ clip, className }: { clip: Clip; className?: string }) {
  const Icon = PLATFORM_ICON[clip.platform];
  return (
    <span
      className={cn("relative flex shrink-0 items-center justify-center overflow-hidden text-white", className)}
      style={{ backgroundImage: `linear-gradient(160deg, hsl(${clip.coverHue} 55% 45%), hsl(${clip.coverHue + 40} 60% 20%))` }}
    >
      <Play className="size-6 opacity-90" />
      <span className="absolute top-1.5 left-1.5 flex size-6 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
        <Icon className="size-3.5" />
      </span>
    </span>
  );
}

// A clip card, built like the campaign card: the cover fills the card's height inside the same inset
// and corner radius (--spacing-inset, --radius-media), and every card is the same height. The status
// pill is the only colour; earnings are plain text ($0.00 muted).
function ClipCard({ clip, now, onOpen }: { clip: Clip; now: Date; onOpen: () => void }) {
  const campaign = getSampleCampaign(clip.campaignId);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex h-37.5 w-full gap-3 rounded-card bg-surface p-inset text-left outline-none transition-transform duration-150 ease-out focus-visible:ring-2 focus-visible:ring-focus/50 active:scale-[0.99]"
    >
      <LoadingImage className="h-full rounded-media">
        <ClipCover clip={clip} className="aspect-[3/4] h-full rounded-media" />
      </LoadingImage>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 py-1.5 pr-2">
        <LoadingText className="flex items-center gap-1.5 text-caption text-muted">
          {campaign && <BrandMark hue={campaign.brand.hue} className="size-[1.125rem]" />}
          <span className="truncate font-medium text-foreground">{campaign?.brand.name}</span>
          <span className="shrink-0 whitespace-nowrap">· {formatAge(clip.postedAt, now)}</span>
        </LoadingText>
        <LoadingText className="truncate text-body font-medium">{clip.title}</LoadingText>
        {/* One slot for the status, whatever it is: the pill, and any extra word inline beside it. */}
        <span className="flex min-w-0 items-center gap-1.5">
          <LoadingButton>
            <ClipStatusChip status={clip.status} />
          </LoadingButton>
          {clip.status === "in_review" && (
            <LoadingText className="truncate text-caption text-muted">· {reviewLine(reviewHoursLeft(clip.minimumReachedAt, now))}</LoadingText>
          )}
        </span>
        <span className="mt-auto flex w-full items-center justify-between gap-2 tabular-nums">
          <LoadingText className="flex items-center gap-1 text-caption text-muted">
            <Eye className="size-3.5" />
            {formatCompact(clip.views)}
          </LoadingText>
          <LoadingText
            title={clip.status === "in_review" ? "Earned so far, waiting for the brand's approval" : undefined}
            className={cn("text-body font-semibold", clip.earnedCents > 0 ? "text-foreground" : "text-muted")}
          >
            {formatUSD(clip.earnedCents)}
          </LoadingText>
        </span>
      </span>
    </button>
  );
}

/** The brand's deadline in a few words, shown beside the In review pill: "Decides within 53h". */
function reviewLine(hoursLeft: number | null) {
  if (hoursLeft === null) return "No deadline yet";
  return hoursLeft > 0 ? `Decides within ${hoursLeft}h` : "Brand is overdue";
}

function ClipSheet({ clip, now, onClose }: { clip: Clip; now: Date; onClose: () => void }) {
  const { explanation, action } = CLIP_STATUS[clip.status];
  const campaign = getSampleCampaign(clip.campaignId);
  const waiting = clip.status === "in_review";
  const hoursLeft = reviewHoursLeft(clip.minimumReachedAt, now);
  // The creator's own take-home terms for this clip's platform, locked when the clip was sent.
  const terms = campaign ? creatorRateFor(campaign, clip.platform) : undefined;
  const minViews = terms ? viewsToMinimum(terms.minPayoutCents, terms.rateCents) : 0;
  const capViews = terms ? viewsToCap(terms) : 0;
  const pastMinimum = clip.views >= minViews;
  const goal = pastMinimum ? capViews : minViews;
  const rows: { label: string; value: string; muted?: boolean }[] = [
    { label: "Views", value: formatCount(clip.views) },
    { label: waiting ? "Earned so far, waiting for approval" : "Earned", value: formatUSD(clip.earnedCents), muted: clip.earnedCents === 0 },
    ...(waiting ? [{ label: "Brand decides", value: hoursLeft === null ? "Once it reaches the minimum" : hoursLeft > 0 ? `Within ${hoursLeft} hours` : "Overdue" }] : []),
    { label: "Keep public until", value: formatDay(clip.keepLiveUntil, "UTC") },
  ];
  return (
    <ResponsiveDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title="Clip details"
      description={explanation}
      footer={
        <>
          <Button variant="secondary" asChild>
            <Link href={`/c/campaigns/${clip.campaignId}`}>View campaign</Link>
          </Button>
          {clip.status === "reconnect_tiktok" ? (
            <Button variant="brand" asChild>
              <Link href="/c/connections">
                <TikTokIcon />
                {action}
              </Link>
            </Button>
          ) : action ? (
            // SAMPLE: the real check arrives with the engine (E4).
            <Button onClick={() => toast("Sample screen", { description: "Clip checks arrive with the engine." })}>{action}</Button>
          ) : null}
        </>
      }
    >
      {/* The clip itself: cover, brand and date, title, its ID, and where it stands. */}
      <div className="flex gap-3 rounded-inner bg-surface-secondary p-inset">
        <ClipCover clip={clip} className="aspect-[3/4] w-16 rounded-thumb" />
        <div className="flex min-w-0 flex-1 flex-col gap-1 py-1 pr-1">
          <p className="flex items-center gap-1.5 text-caption text-muted">
            {campaign && <BrandMark hue={campaign.brand.hue} className="size-4" />}
            <span className="truncate font-medium text-foreground">{campaign?.brand.name}</span>
            <span className="shrink-0">· {formatDate(clip.postedAt, "UTC")}</span>
          </p>
          <p className="line-clamp-2 text-body font-medium">{clip.title}</p>
          <div className="mt-auto flex flex-wrap items-center gap-2">
            <ClipStatusChip status={clip.status} />
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(clip.id).then(() => toast.success("Clip ID copied"), () => toast("Couldn't copy"))}
              className="flex items-center gap-1 rounded-full text-caption text-muted tabular-nums outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus/50"
              title="Copy clip ID"
            >
              {clip.id}
              <Copy className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* How this clip is paid: the campaign's terms for its platform, in the creator's own money. */}
      {terms && (
        <section aria-label="How you're paid" className="flex flex-col gap-3 rounded-inner border border-separator p-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-caption text-muted">
            <span className="flex items-center gap-2 whitespace-nowrap">
              <span className="rounded-full bg-default px-2 py-0.5 font-medium text-foreground">Per view</span>
              How you&apos;re paid
            </span>
            <span className="whitespace-nowrap">Terms locked {formatDate(clip.submittedAt, "UTC")}</span>
          </div>
          <div className="flex flex-col gap-2">
            <p className="flex items-baseline justify-between gap-3 text-small tabular-nums">
              <span>
                <span className="text-subhead font-semibold">{formatCount(clip.views)}</span> <span className="text-muted">views</span>
              </span>
              <span className="text-muted">
                {pastMinimum ? `of ${formatCount(capViews)} for the ${formatUSD(terms.maxPerClipCents)} max` : `of ${formatCount(minViews)} for the ${formatUSD(terms.minPayoutCents)} minimum`}
              </span>
            </p>
            <Progress tone="brand" value={goal > 0 ? Math.min(100, (clip.views / goal) * 100) : 0} aria-label={pastMinimum ? "Views toward the max payout" : "Views toward the minimum"} />
          </div>
          <dl className="grid grid-cols-3 gap-3">
            <Term label="Per 1,000 views" value={formatUSD(terms.rateCents)} />
            <Term label="Min payout" value={formatUSD(terms.minPayoutCents)} />
            <Term label="Max payout" value={formatUSD(terms.maxPerClipCents)} />
          </dl>
          <p className="text-small text-muted">
            Once approved, this clip earns <span className="font-medium text-foreground">{formatUSD(terms.rateCents)} per 1,000 views</span>. Payouts start at{" "}
            <span className="font-medium text-foreground">{formatCount(minViews)} views</span> (the {formatUSD(terms.minPayoutCents)} minimum), then every view counts, up to{" "}
            {formatCount(capViews)} views.
          </p>
        </section>
      )}

      {/* This clip's numbers, as rows (never an empty tile). */}
      <dl className="flex flex-col divide-y divide-separator rounded-inner bg-surface-secondary px-4">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-3 py-3">
            <dt className="text-small text-muted">{r.label}</dt>
            <dd className={cn("text-small font-semibold tabular-nums", r.muted && "text-muted")}>{r.value}</dd>
          </div>
        ))}
      </dl>
    </ResponsiveDialog>
  );
}

function Term({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <dd className="text-body font-semibold tabular-nums">{value}</dd>
      <dt className="order-first text-caption text-muted">{label}</dt>
    </div>
  );
}
