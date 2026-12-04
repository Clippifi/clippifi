"use client";

import dynamic from "next/dynamic";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { TikTokIcon } from "@/components/app/platform-icons";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { UserAvatar } from "@/components/app/user-avatar";
import {
  Block,
  CheckCircle,
  ChevronRight,
  Comment,
  Copy,
  ErrorCircle,
  ExternalLink,
  Flag,
  Heart,
  MoreVertical,
  Play,
  Share,
  Timer,
  Warning,
  ChevronDown,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { InfoTip } from "@/components/app/info-tip";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatCompact, formatCount, formatRelative, formatUSD } from "@/lib/format";
import { engagementRate, rejectionText, reviewChecks, timeLeft } from "@/lib/review";
import type { ReviewClip } from "@/lib/sample-brand";
import { cn } from "@/lib/utils";

const MetricChart = dynamic(() => import("@/components/app/metric-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-32 w-full rounded-inner @3xl/card:h-40" />,
});

/** A clip as the page holds it: the sample/engine shape plus what the brand did on this visit. */
export type CardClip = ReviewClip & { flagged?: boolean; tiktokId?: string };


const PAST = {
  approved: { label: "Approved by you", variant: "success" },
  rejected: { label: "Rejected", variant: "destructive" },
} as const;

const duration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** TikTok's official Embed Player with its own controls (spike 2026-11-27: works from 300px wide). */
export function tiktokPlayerUrl(id: string) {
  if (!/^\d{1,25}$/.test(id)) throw new Error("Not a TikTok post ID");
  return `https://www.tiktok.com/player/v1/${encodeURIComponent(id)}?controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=1&timestamp=1&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0`;
}

/** The chip beside a clip: time left, a pause for our check, or what was decided. Always a word. */
export function ReviewChip({ clip, now, short, className }: { clip: CardClip; now: Date; short?: boolean; className?: string }) {
  if (clip.status !== "pending") {
    const p = PAST[clip.status];
    return (
      <Badge variant={p.variant} className={className}>
        {p.label}
      </Badge>
    );
  }
  if (clip.missing) return <Badge variant="destructive" className={className}>Clip not found</Badge>;
  if (clip.flagged) return <Badge variant="info" className={className}>{short ? "Being checked" : "Clippifi is checking it"}</Badge>;
  // Under the minimum views it isn't earning yet, so the 72-hour clock hasn't started.
  if (clip.dueAt === null) return <Badge variant="secondary" className={className}>{short ? "No deadline" : "No deadline yet"}</Badge>;
  const left = timeLeft(new Date(clip.dueAt), now);
  return (
    <Badge variant={left.tone} className={cn("max-w-full", className)}>
      <Timer />
      <span className="truncate">{short && left.state === "open" && left.minutes < 60 ? "Under 1h left" : left.label}</span>
    </Badge>
  );
}

/**
 * The clip itself. With a real TikTok post ID, TikTok's player plays it in place. Sample clips
 * show a still frame with the clip's caption, the way TikTok frames read before they play.
 */
export function ClipVideo({
  clip,
  variant,
  onPlay,
  onOpenTikTok,
  className,
}: {
  clip: CardClip;
  variant: "player" | "thumb";
  onPlay: () => void;
  onOpenTikTok?: () => void;
  className?: string;
}) {
  const [playing, setPlaying] = useState(false);
  if (variant === "player" && playing && clip.tiktokId && /^\d{1,25}$/.test(clip.tiktokId)) {
    return (
      <iframe
        title={`${clip.creatorName}'s clip on TikTok`}
        src={tiktokPlayerUrl(clip.tiktokId)}
        allow="fullscreen; autoplay; encrypted-media"
        referrerPolicy="no-referrer"
        className={cn("aspect-[9/16] w-full rounded-inner bg-black", className)}
      />
    );
  }
  const thumb = variant === "thumb";
  return (
    <div
      className={cn("relative isolate aspect-[9/16] w-full overflow-hidden bg-black text-white", "rounded-inner", className)}
      style={{ backgroundImage: `linear-gradient(180deg, hsl(${clip.coverHue} 22% 24%) 0%, hsl(${clip.coverHue} 28% 9%) 72%, #000 100%)` }}
    >
      <span className={cn("absolute flex items-center justify-center rounded-full bg-black/45", thumb ? "top-2 left-2 size-6" : "top-3 left-3 size-8")}>
        <TikTokIcon className={thumb ? "size-3.5" : "size-4"} />
      </span>
      <span className={cn("absolute rounded-full bg-black/45 tabular-nums", thumb ? "top-2 right-2 px-1.5 py-0.5 text-fine" : "top-3 right-3 px-2 py-1 text-fine")}>
        {duration(clip.durationSec)}
      </span>
      <p
        className={cn(
          "absolute inset-x-0 text-center font-bold [text-shadow:0_1px_3px_rgb(0_0_0/0.7)]",
          thumb ? "top-[22%] line-clamp-4 px-3 text-small leading-[1.0625rem]" : "top-[20%] px-6 text-[0.9375rem] leading-5",
        )}
      >
        {clip.title}
      </p>
      {clip.missing ? (
        <span className="absolute inset-0 flex items-center justify-center bg-black/60 px-3 text-center text-fine font-semibold">
          Not on TikTok right now
        </span>
      ) : (
        <button
          type="button"
          onClick={() => (clip.tiktokId && !thumb ? setPlaying(true) : onPlay())}
          aria-label={`Play ${clip.creatorName}'s clip`}
          className="absolute inset-0 flex items-center justify-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          <span className={cn("flex items-center justify-center rounded-full bg-white/22 backdrop-blur-sm transition-transform hover:scale-105", thumb ? "size-11" : "size-14")}>
            <Play className={cn("translate-x-px", thumb ? "size-4" : "size-6")} />
          </span>
        </button>
      )}
      {!thumb && !clip.missing && onOpenTikTok && (
        <button
          type="button"
          onClick={onOpenTikTok}
          className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-fine font-medium whitespace-nowrap backdrop-blur-sm outline-none hover:bg-black/70 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <TikTokIcon className="size-3.5" />
          Open on TikTok
          <ExternalLink className="size-3.5" />
        </button>
      )}
    </div>
  );
}

/** The submission's short ID with a copy button; support asks for it. */
function CopyCode({ code }: { code: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`Copy clip ID ${code}`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              toast.success("Clip ID copied.");
            } catch {
              toast.error("Couldn't copy. Select the ID and copy it instead.");
            }
          }}
          className="tap-target relative inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-mono text-fine text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {code}
          <Copy className="size-3" />
        </button>
      </TooltipTrigger>
      <TooltipContent>Copy ID</TooltipContent>
    </Tooltip>
  );
}

/** One fact in a soft tile: the number or state, then what it means. Opens details when it has them. */
function Tile({
  value,
  label,
  short,
  icon,
  tone,
  onOpen,
}: {
  value: string;
  label: string;
  /** Shorter words for the narrow card, so nothing is cut off. */
  short?: { value?: string; label?: string };
  icon?: React.ReactNode;
  tone?: "success" | "warning" | "danger" | "muted";
  onOpen?: () => void;
}) {
  const body = (
    <>
      <span
        className={cn(
          "flex min-w-0 items-center gap-1.5 text-body font-semibold tabular-nums @3xl/card:text-subhead @3xl/card:leading-6 @3xl/card:tracking-[-0.01em]",
          tone === "success" && "text-success",
          tone === "warning" && "text-warning",
          tone === "danger" && "text-destructive",
          tone === "muted" && "text-muted-foreground",
        )}
      >
        {icon}
        <span className="truncate @3xl/card:hidden">{short?.value ?? value}</span>
        <span className="hidden truncate @3xl/card:inline">{value}</span>
      </span>
      <span className="flex items-center gap-1 text-caption text-muted-foreground">
        <span className="truncate @3xl/card:hidden">{short?.label ?? label}</span>
        <span className="hidden truncate @3xl/card:inline">{label}</span>
        {onOpen && <ChevronRight className="size-3 shrink-0" />}
      </span>
    </>
  );
  // Compact card: plain rows, so the clip stays the biggest thing. Wide card: soft tiles.
  const cls =
    "flex min-w-0 flex-col justify-center text-left @3xl/card:gap-0.5 @3xl/card:rounded-inner @3xl/card:bg-muted/70 @3xl/card:px-3.5 @3xl/card:py-2.5";
  return onOpen ? (
    <button
      type="button"
      onClick={onOpen}
      className={cn(cls, "rounded-thumb transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 @3xl/card:hover:bg-muted")}
    >
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/**
 * The clip's numbers: one view curve (views are what the brand pays for), then likes, comments and
 * shares as plain totals with the engagement rate they add up to. No switching: everything at a glance.
 */
function MetricPanel({ clip, now }: { clip: CardClip; now: Date }) {
  const isMobile = useIsMobile();
  const fresh = now.getTime() - new Date(clip.submittedAt).getTime() < 6 * 3_600_000;
  const hours = Math.max(1, Math.round((now.getTime() - new Date(clip.submittedAt).getTime()) / 3_600_000));
  const showMinimum = clip.status === "pending";
  const stats = [
    { key: "likes", label: "Likes", icon: Heart, value: formatCompact(clip.likes) },
    { key: "comments", label: "Comments", icon: Comment, value: formatCompact(clip.comments) },
    { key: "shares", label: "Shares", icon: Share, value: formatCompact(clip.shares) },
  ];
  return (
    <div className="flex min-w-0 flex-col gap-2 @3xl/card:flex-1 @3xl/card:gap-3 @3xl/card:rounded-inner @3xl/card:bg-muted/70 @3xl/card:p-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-small text-muted-foreground">View curve</p>
        <p className="text-small font-semibold tabular-nums @3xl/card:text-subhead">
          {formatCompact(clip.views)} <span className="font-normal text-muted-foreground">views</span>
        </p>
      </div>
      {fresh && <p className="text-fine text-muted-foreground @3xl/card:text-caption">Still coming in. TikTok reports new posts with a delay.</p>}
      {/* On desktop the chart fills the panel down to the bottom of the video. */}
      <div aria-hidden className="@3xl/card:min-h-32 @3xl/card:flex-1">
        <MetricChart
          data={clip.series}
          threshold={showMinimum ? clip.minimumViews : undefined}
          interactive={!isMobile}
          className="h-20 @3xl/card:h-full"
        />
      </div>
      <p className="sr-only">
        Views rose from 0 to {formatCompact(clip.views)} over {hours} hours.
      </p>
      {showMinimum && (
        <p className="flex items-center gap-2 text-fine text-muted-foreground @3xl/card:text-caption">
          <span aria-hidden className="w-4 border-t border-dashed border-muted-foreground/70" />
          {clip.soFarCents > 0 ? "Earning started at " : "Earns from "}
          {formatCount(clip.minimumViews)} views
        </p>
      )}
      {/* Likes, comments, shares and the engagement rate: plain numbers, one row. */}
      <dl className="grid grid-cols-4 gap-1 border-t border-hairline pt-2 @3xl/card:pt-3">
        {stats.map((m) => (
          <div key={m.key} className="flex min-w-0 flex-col">
            <dt className="sr-only @xs/card:not-sr-only @xs/card:truncate @xs/card:text-fine @xs/card:text-muted-foreground">{m.label}</dt>
            <dd className="flex items-center gap-1 text-small leading-5 font-semibold tabular-nums">
              {/* The narrowest cards show the icons instead of the words. */}
              <m.icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground @xs/card:hidden" />
              {m.value}
            </dd>
          </div>
        ))}
        <div className="flex min-w-0 flex-col">
          <dt className="sr-only @xs/card:not-sr-only @xs/card:flex @xs/card:min-w-0 @xs/card:items-center @xs/card:gap-1 @xs/card:text-fine @xs/card:text-muted-foreground">
            <span className="truncate">Engagement</span>
            <span className="-my-1 hidden @md/card:inline-flex">
              <InfoTip label="engagement">Likes, comments and shares added up, divided by views. It shows how many viewers did something with the clip.</InfoTip>
            </span>
          </dt>
          <dd className="text-small leading-5 font-semibold tabular-nums">
            {engagementRate(clip)} <span className="font-normal text-muted-foreground @xs/card:hidden">eng.</span>
          </dd>
        </div>
      </dl>
    </div>
  );
}

// One clip, as a wide card (reference: brand Submissions). Header: who, when, the clip's ID, the
// countdown and the decisions. Body: the clip on the left; money so far (fee included), our checks
// and the campaign's rules as tiles, then the growth chart. Approved and Rejected use the same card
// without the decision buttons (plan v2, V1). Phones: a compact card; the clip opens full screen.
export function ReviewCard({
  clip,
  now,
  headingRef,
  onPlay,
  onOpenPlayer,
  onOpenTikTok,
  onApprove,
  onReject,
  onFlag,
  onBlock,
  onReport,
}: {
  clip: CardClip;
  now: Date;
  headingRef: (el: HTMLHeadingElement | null) => void;
  /** The in-card player's play button (sample clips: a note; real clips play in place). */
  onPlay: () => void;
  /** The compact card's thumbnail: opens the clip full screen. */
  onOpenPlayer: () => void;
  onOpenTikTok: () => void;
  onApprove: () => void;
  onReject: () => void;
  onFlag: () => void;
  onBlock: () => void;
  onReport: () => void;
}) {
  const id = useId();
  const [details, setDetails] = useState<"checks" | "rules" | null>(null);
  const [showMetrics, setShowMetrics] = useState(false);
  // Wide cards (the @3xl/card layout, 48rem) always show the view curve; narrow ones fold it.
  // Measured, not just hidden with CSS: a hidden chart still draws at 0×0 and warns.
  const [wide, setWide] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const observer = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= 48 * rem));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const checks = reviewChecks(clip);
  const pending = clip.status === "pending";
  // A missing clip is the brand's call like any other (PRODUCT.md 2026-12-01); only our own check holds approval.
  const approveBlocked = clip.flagged ? (clip.missing ? `${id}-missing` : `${id}-flagged`) : undefined;
  const when = pending ? formatRelative(new Date(clip.submittedAt), now) : formatRelative(new Date(clip.decidedAt!), now);

  const money =
    clip.status === "rejected"
      ? { value: formatUSD(0), label: "Nothing was paid", tone: "muted" as const }
      : clip.flagged
        ? { value: formatUSD(clip.soFarCents), label: "Held while we check", tone: "muted" as const }
        : clip.soFarCents > 0
          ? { value: formatUSD(clip.soFarCents), label: "So far, fee included", tone: undefined }
          : { value: "Not earning yet", label: clip.views >= clip.minimumViews ? "Reached the minimum" : `${formatCount(clip.minimumViews - clip.views)} more views to start`, tone: "muted" as const };

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`More for ${clip.creatorName}'s clip`} className="-my-1 -mr-2 @3xl/card:hidden">
          <MoreVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {pending ? (
          <>
            <DropdownMenuItem onSelect={onFlag} disabled={clip.flagged}>
              <Flag /> Ask Clippifi to check this clip
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onBlock} variant="destructive">
              <Block /> Block this creator
            </DropdownMenuItem>
          </>
        ) : (
          clip.status !== "rejected" && (
            <DropdownMenuItem onSelect={onReport}>
              <Flag /> Report a problem
            </DropdownMenuItem>
          )
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <article ref={cardRef} aria-labelledby={`${id}-name`} className="@container/card overflow-hidden rounded-card bg-card">
      <header className="flex items-start gap-3 border-b border-hairline px-4 py-3.5 @3xl/card:items-center @3xl/card:px-5 @3xl/card:py-4">
        <UserAvatar user={{ name: clip.handle }} className="size-9 @3xl/card:size-10" />
        <div className="flex min-w-0 flex-1 flex-col gap-1 @3xl/card:gap-0.5">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <h3
              id={`${id}-name`}
              ref={headingRef}
              tabIndex={-1}
              className="truncate rounded-thumb text-body font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              @{clip.handle}
            </h3>
          </div>
          <p className="flex min-w-0 items-center gap-1.5 text-caption text-muted-foreground">
            <span className="hidden min-w-0 truncate @md/card:inline">{clip.creatorName} ·</span>
            <span className="shrink-0">{pending ? when : `${PAST[clip.status as keyof typeof PAST].label.split(" ")[0]} ${when}`}</span>
            <CopyCode code={clip.code} />
          </p>
        </div>
        <ReviewChip clip={clip} now={now} className="hidden shrink-0 @3xl/card:inline-flex" />
        <div className="hidden shrink-0 items-center gap-2 @3xl/card:flex">
          {pending ? (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="secondary" size="icon" onClick={onFlag} disabled={clip.flagged} aria-label="Ask Clippifi to check this clip">
                    <Flag />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Ask Clippifi to check this clip</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="secondary" size="icon" onClick={onBlock} aria-label={`Block @${clip.handle}`}>
                    <Block />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Block this creator</TooltipContent>
              </Tooltip>
              {pending && (
                <>
                  <Button variant="destructive" onClick={onReject} aria-label={`Reject @${clip.handle}'s clip`}>
                    <ErrorCircle />
                    Reject
                  </Button>
                  <Button onClick={onApprove} disabled={Boolean(approveBlocked)} aria-describedby={approveBlocked} aria-label={`Approve @${clip.handle}'s clip`}>
                    <CheckCircle />
                    Approve
                  </Button>
                </>
              )}
            </>
          ) : (
            clip.status !== "rejected" && (
              <Button variant="secondary" onClick={onReport}>
                <Flag />
                Report a problem
              </Button>
            )
          )}
        </div>
        {menu}
      </header>

      <div
        className={cn(
          "grid grid-cols-[minmax(0,min(34%,8.5rem))_minmax(0,1fr)] gap-x-3.5 gap-y-3 p-4 [grid-template-areas:'video_tiles'_'chart_chart']",
          "@3xl/card:grid-cols-[300px_minmax(0,1fr)] @3xl/card:gap-5 @3xl/card:p-5 @3xl/card:[grid-template-areas:'video_tiles'_'video_chart']",
          "@3xl/card:grid-rows-[auto_1fr]",
        )}
      >
        <div className="[grid-area:video] @3xl/card:self-start">
          <ClipVideo clip={clip} variant="thumb" onPlay={onOpenPlayer} className="@3xl/card:hidden" />
          <ClipVideo clip={clip} variant="player" onPlay={onPlay} onOpenTikTok={onOpenTikTok} className="hidden @3xl/card:block" />
        </div>

        <div className="flex min-w-0 flex-col gap-3 [grid-area:tiles] @3xl/card:grid @3xl/card:grid-cols-1 @3xl/card:gap-3 @4xl/card:grid-cols-3">
          <ReviewChip clip={clip} now={now} short className="self-start px-2 text-fine @3xl/card:hidden" />
          <Tile value={money.value} label={money.label} tone={money.tone} />
          {clip.missing ? (
            <Tile value="Clip not found" label="Gone from TikTok" tone="danger" icon={<ErrorCircle className="size-3.5 shrink-0 @3xl/card:size-4" />} onOpen={() => setDetails("checks")} />
          ) : (
            <Tile
              value={checks.clean ? "All checks passed" : "1 warning"}
              short={{
                value: checks.clean ? "Checks passed" : "1 warning",
                label: checks.clean ? "No view jumps" : clip.warning === "views_spike" ? "Sudden view jump" : "Few likes",
              }}
              label={checks.clean ? "No unusual view jumps" : checks.items.find((c) => !c.ok)!.text.replace(/\. We're checking\.$/, "")}
              tone={checks.clean ? "success" : "warning"}
              icon={checks.clean ? <CheckCircle className="size-3.5 shrink-0 @3xl/card:size-4" /> : <Warning className="size-3.5 shrink-0 @3xl/card:size-4" />}
              onOpen={() => setDetails("checks")}
            />
          )}
          <Tile value={`${clip.rules.length} rules`} label="Check against the brief" short={{ label: "From the brief" }} onOpen={() => setDetails("rules")} />
        </div>

        <div className="flex min-w-0 flex-col gap-3 [grid-area:chart] @3xl/card:min-h-0">
          {/* Why Approve is off, for screen readers. On screen the status says it in a few words
              (the "Clip not found" tile, the "Clippifi is checking it" badge); details sit one tap
              away in the tile, never as a block of text on the card. */}
          {pending && clip.missing && (
            <span id={`${id}-missing`} className="sr-only">
              Clip not found on TikTok.
            </span>
          )}
          {pending && clip.flagged && !clip.missing && (
            <span id={`${id}-flagged`} className="sr-only">
              Clippifi is checking this clip. Approval waits until we decide.
            </span>
          )}
          {clip.status === "rejected" && (
            <div className="rounded-inner bg-destructive-muted px-3.5 py-3 text-small">
              <p className="font-semibold text-destructive">What the creator saw</p>
              <p className="text-foreground/85">{rejectionText(clip.missedRules ?? [], clip.note) || "Rejected."}</p>
            </div>
          )}
          {/* Phones: the view curve and likes fold into one row you tap to open, so each card is
              about a third of a screen and a long list scrolls fast. Wide cards show them always. */}
          <button
            type="button"
            onClick={() => setShowMetrics((v) => !v)}
            aria-expanded={showMetrics}
            className="tap-target flex items-center justify-between gap-3 rounded-inner bg-muted px-3.5 py-2.5 text-small @3xl/card:hidden"
          >
            <span className="text-muted-foreground">Views and likes</span>
            <span className="flex items-center gap-1.5 font-semibold tabular-nums">
              {formatCompact(clip.views)} views
              <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", showMetrics && "rotate-180")} />
            </span>
          </button>
          {(wide || showMetrics) && <MetricPanel clip={clip} now={now} />}
        </div>
      </div>

      {pending && (
        <div className="px-4 pb-4 @3xl/card:hidden">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="destructive" size="lg" onClick={onReject} aria-label={`Reject @${clip.handle}'s clip`}>
                <ErrorCircle />
                Reject
              </Button>
              <Button size="lg" onClick={onApprove} disabled={Boolean(approveBlocked)} aria-describedby={approveBlocked} aria-label={`Approve @${clip.handle}'s clip`}>
                <CheckCircle />
                Approve
              </Button>
            </div>
        </div>
      )}

      <ResponsiveDialog
        open={details !== null}
        onOpenChange={(open) => !open && setDetails(null)}
        title={details === "rules" ? "Campaign rules" : clip.missing ? "Clip not found" : "Our checks"}
        description={
          details === "rules"
            ? "Rejections must point to one of these."
            : clip.missing
              ? "Deleted or made private. Views stopped counting; it keeps what it earned before."
              : "What we checked before this clip reached you."
        }
        footer={
          <Button variant="secondary" onClick={() => setDetails(null)}>
            Done
          </Button>
        }
      >
        {details === "rules" ? (
          <ul className="flex flex-col gap-2 text-body">
            {clip.rules.map((r) => (
              <li key={r} className="flex items-start gap-2">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
                <span className={cn(clip.missedRules?.includes(r) && "font-semibold text-destructive")}>
                  {r}
                  {clip.missedRules?.includes(r) && " (missed)"}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          !clip.missing && (
            <ul className="flex flex-col gap-2 text-body">
              {checks.items.map((c) => (
                <li key={c.text} className="flex items-start gap-2">
                  {c.ok ? <CheckCircle className="mt-0.5 size-4 shrink-0 text-success" /> : <Warning className="mt-0.5 size-4 shrink-0 text-warning" />}
                  <span>{c.text}</span>
                </li>
              ))}
            </ul>
          )
        )}
      </ResponsiveDialog>
    </article>
  );
}
