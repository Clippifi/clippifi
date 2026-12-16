"use client";

import { FILTER_GAP } from "@/components/app/page-header";
import { PinnedToolbar } from "@/components/app/header-action";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useState } from "react";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BrandMark } from "@/components/app/campaign-card";
import { LoadingButton, LoadingImage, LoadingText } from "@/components/app/loadable";
import { ClipStatusChip } from "@/components/app/clip-status-chip";
import { EmptyState } from "@/components/app/empty-state";
import { ClipCover, ClipDetails, PLATFORM_ICON } from "@/components/app/clip-details";
import { Clapperboard, Eye, Play } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { type ClipStatus } from "@/lib/clip-status";
import { formatCompact, formatUSD } from "@/lib/format";
import { getSampleCampaign, type Clip, type EarningRound } from "@/lib/sample-data";
import { cn } from "@/lib/utils";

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

export function ClipsView({ clips, rounds, now }: { clips: Clip[]; rounds: EarningRound[]; now: Date }) {
  const [filter, setFilter] = useQueryState("show", parseAsStringLiteral(FILTERS.map((x) => x.value)).withDefault("all"));
  const [openId, setOpenId] = useState<string | null>(null);
  const shown = clips.filter((c) => inFilter(c, filter));
  const open = clips.find((c) => c.id === openId);

  return (
    <div className={cn("@container/clips flex flex-col", FILTER_GAP)}>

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
          <EmptyState icon={<Clapperboard />} title={filter === "all" ? "No clips yet" : "Nothing here right now"} description={filter === "all" ? "Clips you submit show here, with their views and earnings." : "Clips with this status will show up here."} />
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 @3xl/clips:grid-cols-4">
          {shown.map((clip) => (
            <li key={clip.id} className="min-w-0">
              <ClipCard clip={clip} onOpen={() => setOpenId(clip.id)} />
            </li>
          ))}
        </ul>
      )}

      {open && <ClipDetails clip={open} rounds={rounds} now={now} onClose={() => setOpenId(null)} />}
    </div>
  );
}

// A clip as a tall card: its cover is the hero (status top left, platform top right, play in the
// middle), then brand, title, views and earnings (plain text; the status is the only colour).
function ClipCard({ clip, onOpen }: { clip: Clip; onOpen: () => void }) {
  const campaign = getSampleCampaign(clip.campaignId);
  const Icon = PLATFORM_ICON[clip.platform];
  // SAMPLE: a real clip opens in TikTok's own player; sample clips have no video.
  const play = () => toast("Sample clip", { description: "Real clips play right here, in TikTok's own player." });
  return (
    <article className="flex h-full flex-col gap-3 rounded-card bg-surface p-inset">
      <LoadingImage className="rounded-media">
        <ClipCover clip={clip} className="aspect-[9/14] w-full rounded-media">
          <span className="absolute top-2 left-2 max-w-[calc(100%-3rem)]">
            <ClipStatusChip status={clip.status} onCover />
          </span>
          <span className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-surface text-foreground shadow-sm [&_svg]:size-4" aria-label={clip.platform}>
            <Icon />
          </span>
          <button
            type="button"
            onClick={play}
            aria-label={`Play ${clip.title}`}
            className="flex size-12 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-transform outline-none hover:scale-105 focus-visible:ring-2 focus-visible:ring-white/70 [&_svg]:size-5"
          >
            <Play />
          </button>
        </ClipCover>
      </LoadingImage>
      <div className="flex min-w-0 flex-1 flex-col gap-1 px-1.5">
        <LoadingText className="flex min-w-0 items-center gap-1.5 text-caption text-muted">
          {campaign && <BrandMark hue={campaign.brand.hue} className="size-4 shrink-0" />}
          <span className="truncate">{campaign?.brand.name}</span>
        </LoadingText>
        <LoadingText as="h3" className="truncate text-body font-medium" title={clip.title}>
          {clip.title}
        </LoadingText>
        <div className="mt-1 flex items-baseline justify-between gap-2 text-small tabular-nums">
          <LoadingText className="flex items-center gap-1 text-muted [&_svg]:size-3.5">
            <Eye aria-hidden />
            {formatCompact(clip.views)}
            <span className="sr-only">views</span>
          </LoadingText>
          <LoadingText className={cn("font-semibold", clip.earnedCents > 0 ? "text-foreground" : "text-muted")}>{formatUSD(clip.earnedCents)}</LoadingText>
        </div>
      </div>
      <LoadingButton className="w-full">
        <Button variant="secondary" size="sm" className="w-full" onClick={onOpen}>
          View details
        </Button>
      </LoadingButton>
    </article>
  );
}
