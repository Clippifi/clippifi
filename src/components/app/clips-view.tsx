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
import { Clapperboard, Eye, Play } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { CLIP_STATUS, reviewHoursLeft, type ClipStatus } from "@/lib/clip-status";
import { formatAge, formatCompact, formatDay, formatUSD } from "@/lib/format";
import { getSampleCampaign, type Clip } from "@/lib/sample-data";
import { cn } from "@/lib/utils";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";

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
  const stats: { label: string; value: number | string; format?: Intl.NumberFormatOptions }[] = [
    { label: "Views", value: clip.views, format: COMPACT },
    { label: waiting ? "Waiting for approval" : "Earned", value: clip.earnedCents / 100, format: DOLLARS },
    ...(waiting ? [{ label: "Brand decides within", value: hoursLeft === null ? "Starts at the minimum views" : hoursLeft > 0 ? `${hoursLeft} hours` : "Overdue" }] : []),
    { label: "Keep public until", value: formatDay(clip.keepLiveUntil, "UTC") },
  ];
  return (
    <ResponsiveDialog
      open
      onOpenChange={(next) => !next && onClose()}
      title={clip.title}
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
      <div className="flex flex-wrap items-center gap-2">
        <ClipStatusChip status={clip.status} />
        {campaign && <span className="truncate text-caption text-muted">{campaign.title}</span>}
      </div>
      <StatTiles variant="inset" columns={2}>
        {stats.map((stat) => (
          <StatTile key={stat.label} label={stat.label} value={stat.value} format={stat.format} />
        ))}
      </StatTiles>
    </ResponsiveDialog>
  );
}
