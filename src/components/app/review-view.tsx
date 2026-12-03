"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import { toast } from "sonner";
import { ClipPlayerDrawer } from "@/components/app/clip-player-drawer";
import { Confirm } from "@/components/app/confirm";
import { EmptyState } from "@/components/app/empty-state";
import { InstagramIcon, TikTokIcon, YouTubeIcon } from "@/components/app/platform-icons";
import { RejectDialog } from "@/components/app/reject-dialog";
import { ReviewCard, type CardClip } from "@/components/app/review-card";
import { useTabState } from "@/hooks/use-tab-state";
import { BlockDialog, FlagDialog, ReportDialog } from "@/components/app/review-dialogs";
import { CheckCircle, Megaphone, MoreVertical, Plus, Search, Sliders } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import * as Sentry from "@sentry/nextjs";
import { setReviewCount } from "@/hooks/use-review-count";
import { formatUSD } from "@/lib/format";
import { rejectionText, REVIEW_DEADLINE_HOURS, reviewChecks, visitSummary } from "@/lib/review";
import type { ReviewClip } from "@/lib/sample-brand";

const UNDO_MS = 10_000; // plan D13
const SETTLES_AFTER_DAYS = 10; // SAMPLE: a 7-day round plus the 3-day hold; the engine knows each round

const STATUSES = ["pending", "approved", "rejected"] as const;
const SORTS = ["time", "newest", "views"] as const;
const SHOWS = ["all", "warning", "missing"] as const;
type Status = (typeof STATUSES)[number];
type Sort = (typeof SORTS)[number];
type Show = (typeof SHOWS)[number];
type Decision = { kind: "approved" | "rejected"; picked?: string[]; note?: string; at: string };
type Pending = { ids: string[]; items: CardClip[]; decision: Decision; timer: ReturnType<typeof setTimeout> };

/** The page's clock: starts at the sample's "now" and moves on in real time, checked once a minute. */
function useNow(startIso: string) {
  const start = useMemo(() => new Date(startIso).getTime(), [startIso]);
  const [now, setNow] = useState(() => new Date(start));
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setNow(new Date(start + Date.now() - t0)), 60_000);
    return () => clearInterval(id);
  }, [start]);
  return now;
}

// SAMPLE: decisions stay in this page until the engine saves them (E2). Saving failures bring the
// card back with a Try again toast (D5).
const saveDecision: (ids: string[], decision: Decision) => Promise<void> = async () => {};

// Brand Submissions (/b/submissions), plan v2 (private-docs/docs/designs/review-inbox-v2.md): every clip
// creators submitted to this brand, as Pending, Approved and Rejected, each a wide card.
export function ReviewView({
  clips: initial,
  sampleNow,
  hasLiveCampaign,
  lockedCampaign,
}: {
  clips: ReviewClip[];
  sampleNow: string;
  hasLiveCampaign: boolean;
  /** On a campaign's own page: only its clips, and no campaign picker (design review 1B). */
  lockedCampaign?: string;
}) {
  const reduceMotion = useReducedMotion();
  const now = useNow(sampleNow);
  // What the brand is looking at lives in the web address: Back, reload and shared links keep it.
  const [status, setStatus] = useQueryState("status", parseAsStringLiteral(STATUSES).withDefault("pending"));
  const [pickedCampaign, setCampaign] = useQueryState("campaign", parseAsString.withDefault("all"));
  const campaign = lockedCampaign ?? pickedCampaign;
  const [query, setQuery] = useQueryState("q", parseAsString.withDefault(""));
  const [sort, setSort] = useQueryState("sort", parseAsStringLiteral(SORTS).withDefault("time"));
  const [show, setShow] = useQueryState("show", parseAsStringLiteral(SHOWS).withDefault("all"));
  // SAMPLE: decisions, flags and blocks stay in this tab until the engine saves them (E2).
  const [decided, setDecided] = useTabState<Record<string, Decision>>("clippifi:submissions:decided", {});
  const [flagged, setFlagged] = useTabState<string[]>("clippifi:submissions:flagged", []);
  const [blocked, setBlocked] = useTabState<string[]>("clippifi:submissions:blocked", []);
  const [rejecting, setRejecting] = useState<CardClip | null>(null);
  const [flagging, setFlagging] = useState<CardClip | null>(null);
  const [blocking, setBlocking] = useState<CardClip | null>(null);
  const [reporting, setReporting] = useState<CardClip | null>(null);
  const [playing, setPlaying] = useState<CardClip | null>(null);
  const headings = useRef(new Map<string, HTMLHeadingElement>());
  const caughtUp = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null>(null);

  // A decision is saved only after its 10-second Undo window, so Undo really cancels it. Leaving
  // the page saves whatever is still waiting.
  const pending = useRef(new Map<string, Pending>());
  useEffect(() => {
    const waitingToSave = pending.current;
    const flush = () => {
      for (const [key, p] of waitingToSave) {
        clearTimeout(p.timer);
        waitingToSave.delete(key);
        // No screen to show an error on once the page is gone: report it, so the decision isn't lost silently.
        saveDecision(p.ids, p.decision).catch((error) => Sentry.captureException(error, { extra: { ids: p.ids, decision: p.decision.kind } }));
      }
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  // Every clip with what happened on this visit applied: decisions, flags and blocks.
  const clips: CardClip[] = initial.map((c) => {
    const d = decided[c.id];
    const settled = c.decidedAt && now.getTime() - new Date(c.decidedAt).getTime() > SETTLES_AFTER_DAYS * 86_400_000;
    // A block rejects waiting clips and takes back approved money that hasn't settled; settled money is final.
    if (blocked.includes(c.handle) && (c.status === "pending" || (c.status === "approved" && !settled))) {
      return { ...c, status: "rejected", decidedAt: now.toISOString(), missedRules: [], note: "Creator blocked", soFarCents: 0 };
    }
    if (d) return { ...c, status: d.kind, decidedAt: d.at, missedRules: d.picked, note: d.note, soFarCents: d.kind === "rejected" ? 0 : c.soFarCents };
    return flagged.includes(c.id) ? { ...c, flagged: true } : c;
  });

  const isOpen = (c: CardClip) => c.status === "pending";
  const inTab = (c: CardClip, s: Status) => c.status === s;
  const campaigns = [...new Map(initial.map((c) => [c.campaignId, c.campaignTitle])).entries()];
  const scoped = clips.filter((c) => campaign === "all" || c.campaignId === campaign);
  const counts = {
    pending: scoped.filter((c) => inTab(c, "pending")).length,
    approved: scoped.filter((c) => inTab(c, "approved")).length,
    rejected: scoped.filter((c) => inTab(c, "rejected")).length,
  };
  const q = query.trim().toLowerCase().replace(/^@/, "");
  const matches = (c: CardClip) => q === "" || [c.creatorName, c.handle, c.title, c.code].some((v) => v.toLowerCase().includes(q));
  const shown = scoped
    .filter((c) => inTab(c, status) && matches(c))
    .filter((c) => status !== "pending" || show === "all" || (show === "missing" ? c.missing : !reviewChecks(c).clean))
    .sort((a, b) =>
      sort === "views"
        ? b.views - a.views
        : sort === "newest" || status !== "pending"
          ? (b.decidedAt ?? b.submittedAt).localeCompare(a.decidedAt ?? a.submittedAt)
          : (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999"), // earliest deadline (overdue) first; no deadline last
    );
  const openCount = clips.filter(isOpen).length;
  const clean = scoped.filter((c) => isOpen(c) && !c.missing && !c.flagged && reviewChecks(c).clean);
  const cleanCents = clean.reduce((t, c) => t + c.soFarCents, 0);
  const filtering = q !== "" || show !== "all";

  // The menu's "Submissions" count follows what's still waiting.
  useEffect(() => setReviewCount(openCount), [openCount]);
  useEffect(() => () => setReviewCount(null), []);

  // After a decision, focus moves to the next clip, or to "All caught up" (D10).
  useEffect(() => {
    const id = focusNext.current;
    if (!id) return;
    focusNext.current = null;
    if (id === "caught-up") caughtUp.current?.focus();
    else headings.current.get(id)?.focus();
  });

  // This visit's decisions, for the "All caught up" summary (D7).
  const decidedHere = initial.filter((c) => decided[c.id] && !blocked.includes(c.handle));
  const approvedHere = decidedHere.filter((c) => decided[c.id].kind === "approved");
  const summary = visitSummary(
    { count: approvedHere.length, cents: approvedHere.reduce((t, c) => t + c.soFarCents, 0) },
    decidedHere.length - approvedHere.length,
  );

  function undo(key: string) {
    const p = pending.current.get(key);
    if (!p) {
      // The toast can outlive the window while it's hovered; by then the decision is saved.
      toast.message("Already saved", { description: "Undo works for 10 seconds after a decision." });
      return;
    }
    clearTimeout(p.timer);
    pending.current.delete(key);
    setDecided((d) => Object.fromEntries(Object.entries(d).filter(([id]) => !p.ids.includes(id))));
    // The toast gives focus back to where it was once it closes (~200ms); focus the clip after that.
    setTimeout(() => headings.current.get(p.ids[0])?.focus(), 450);
  }

  async function save(key: string) {
    const p = pending.current.get(key);
    if (!p) return;
    pending.current.delete(key);
    try {
      await saveDecision(p.ids, p.decision);
    } catch {
      setDecided((d) => Object.fromEntries(Object.entries(d).filter(([id]) => !p.ids.includes(id))));
      toast.error("Couldn't save your decision. Check your connection and try again.", {
        action: { label: "Try again", onClick: () => decide(p.items, p.decision) },
      });
    }
  }

  function decide(all: CardClip[], decision: Omit<Decision, "at">) {
    const waiting = new Set([...pending.current.values()].flatMap((p) => p.ids));
    const items = all.filter((i) => !decided[i.id] && !waiting.has(i.id) && !blocked.includes(i.handle));
    if (items.length === 0) return;
    const ids = items.map((i) => i.id);
    const full: Decision = { ...decision, at: now.toISOString() };
    const index = shown.findIndex((v) => v.id === ids[0]);
    const remaining = shown.filter((v) => !ids.includes(v.id));
    setDecided((d) => ({ ...d, ...Object.fromEntries(ids.map((id) => [id, full])) }));
    focusNext.current = remaining[Math.min(Math.max(index, 0), remaining.length - 1)]?.id ?? "caught-up";
    const key = ids.join(",");
    const earlier = pending.current.get(key);
    if (earlier) clearTimeout(earlier.timer);
    pending.current.set(key, { ids, items, decision: full, timer: setTimeout(() => void save(key), UNDO_MS) });
    const handle = items[0].handle;
    const message =
      items.length > 1 ? `Approved ${items.length} clips.` : decision.kind === "approved" ? `Approved @${handle}'s clip.` : `Rejected @${handle}'s clip.`;
    toast[decision.kind === "approved" ? "success" : "message"](message, {
      description: decision.kind === "rejected" ? rejectionText(decision.picked ?? [], decision.note) : undefined,
      duration: UNDO_MS,
      action: { label: "Undo", onClick: () => undo(key) },
    });
  }

  // What blocking this creator would do, worked out for the dialog (V3, V4).
  const blockImpact = (handle: string) => {
    const theirs = clips.filter((c) => c.handle === handle);
    const unsettled = theirs.filter(
      (c) => c.status === "approved" && now.getTime() - new Date(c.decidedAt!).getTime() <= SETTLES_AFTER_DAYS * 86_400_000,
    );
    return {
      waiting: theirs.filter((c) => c.status === "pending").length,
      approved: { count: unsettled.length, cents: unsettled.reduce((t, c) => t + c.soFarCents, 0) },
    };
  };

  const sampleClip = () => toast("Sample clip", { description: "Real clips play right here, in TikTok's own player." });
  const clearFilters = () => {
    setQuery("");
    setShow("all");
  };

  const filterMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="icon" aria-label="Sort and filter">
          <Sliders />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Sort</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={sort} onValueChange={(v) => setSort(v as Sort)}>
          <DropdownMenuRadioItem value="time" disabled={status !== "pending"}>
            Least time left
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="newest">Newest</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="views">Most views</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        {status === "pending" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Show</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={show} onValueChange={(v) => setShow(v as Show)}>
              <DropdownMenuRadioItem value="all">All clips</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="warning">With a warning</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="missing">Not found on TikTok</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const moreMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="icon" aria-label="More actions">
          <MoreVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {/* A quiet shortcut: the per-card Approve stays the main action (D3). */}
        <Confirm
          trigger={
            <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={status !== "pending" || clean.length < 2}>
              <CheckCircle /> Approve all clean clips ({clean.length})
            </DropdownMenuItem>
          }
          title={`Approve ${clean.length} clips?`}
          description={`${formatUSD(cleanCents)} so far, fee included. Clips with a warning, flagged, or not found aren't included.`}
          confirmLabel={`Approve ${clean.length} clips`}
          onConfirm={async () => {
            decide(clean, { kind: "approved" });
          }}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="@container/review flex flex-col gap-5">
      {/* Clips today; drafts (videos approved before posting) come after the money loop. */}
      {/* Inside a campaign page the page's own tabs are already on top: no second underline row. */}
      {!lockedCampaign && (
      <Tabs value="clips" className="gap-0">
        <TabsList aria-label="Submissions">
          <TabsTrigger value="clips">
            Clips
          </TabsTrigger>
          <TabsTrigger value="drafts" disabled>
            Drafts <Badge variant="secondary">Soon</Badge>
          </TabsTrigger>
        </TabsList>
      </Tabs>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 @3xl/review:flex-row @3xl/review:items-center">
          {!lockedCampaign && (
          <Select value={campaign} onValueChange={setCampaign}>
            <SelectTrigger aria-label="Campaign" className="w-full min-w-0 rounded-full @3xl/review:w-64">
              {/* Long campaign names end in "…" instead of running under the arrow. */}
              <span className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                <Megaphone className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 truncate">
                  <SelectValue />
                </span>
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All campaigns</SelectItem>
              {campaigns.map(([id, title]) => (
                <SelectItem key={id} value={id}>
                  {title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          )}
          <Tabs
            value={status}
            onValueChange={(v) => {
              setStatus(v as Status);
              setSort(v === "pending" ? "time" : "newest");
              setShow("all");
            }}
          >
            <TabsList variant="segmented" aria-label="Status" className="w-full @3xl/review:w-fit">
              <TabsTrigger value="pending" className="flex-1 px-2 @3xl/review:flex-none @3xl/review:px-3.5">
                Pending <span data-count>{counts.pending}</span>
              </TabsTrigger>
              <TabsTrigger value="approved" className="flex-1 px-2 @3xl/review:flex-none @3xl/review:px-3.5">
                Approved <span data-count>{counts.approved}</span>
              </TabsTrigger>
              <TabsTrigger value="rejected" className="flex-1 px-2 @3xl/review:flex-none @3xl/review:px-3.5">
                Rejected <span data-count>{counts.rejected}</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <div className="flex items-center gap-2 @3xl/review:justify-end">
          <InputGroup className="h-10 flex-1 rounded-full border-transparent bg-muted @3xl/review:max-w-80 @3xl/review:flex-none @3xl/review:basis-80">
            <InputGroupAddon>
              <Search className="text-muted-foreground" />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, @handle or ID"
              aria-label="Search clips"
              className="text-body"
            />
          </InputGroup>
          <ToggleGroup type="single" value="tiktok" aria-label="Platform" className="hidden rounded-full bg-muted p-1 @3xl/review:flex">
            <ToggleGroupItem value="tiktok" aria-label="TikTok" className="size-8 rounded-full data-[state=on]:bg-card data-[state=on]:shadow-sm">
              <TikTokIcon className="size-4" />
            </ToggleGroupItem>
            {[
              { v: "instagram", label: "Instagram", Icon: InstagramIcon },
              { v: "youtube", label: "YouTube", Icon: YouTubeIcon },
            ].map(({ v, label, Icon }) => (
              <Tooltip key={v}>
                <TooltipTrigger asChild>
                  <span tabIndex={0} className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                    <ToggleGroupItem value={v} disabled aria-label={`${label} (coming soon)`} className="size-8 rounded-full">
                      <Icon className="size-4" />
                    </ToggleGroupItem>
                  </span>
                </TooltipTrigger>
                <TooltipContent>{label}: coming soon</TooltipContent>
              </Tooltip>
            ))}
          </ToggleGroup>
          {filterMenu}
          {moreMenu}
        </div>
      </div>

      {shown.length === 0 ? (
        <div ref={caughtUp} tabIndex={-1} className="rounded-card bg-card outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          {filtering ? (
            <EmptyState
              icon={<Search />}
              title="No clips match"
              description="Try another name, @handle or clip ID."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Clear search and filters
                </Button>
              }
            />
          ) : status !== "pending" ? (
            <EmptyState
              icon={<CheckCircle />}
              title={status === "approved" ? "No approved clips yet" : "No rejected clips"}
              description={
                status === "approved"
                  ? "Clips you approve show here."
                  : "Clips you reject show here, with the reason the creator saw."
              }
            />
          ) : !hasLiveCampaign && initial.length === 0 ? (
            <EmptyState
              icon={<Megaphone />}
              title="No clips yet"
              description="Clips show here once a campaign is live."
              action={
                <Button variant="brand" asChild>
                  <Link href="/b/campaigns/new">
                    <Plus />
                    New campaign
                  </Link>
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<CheckCircle />}
              title="You're all caught up"
              description={summary ?? `New clips show here. You have ${REVIEW_DEADLINE_HOURS} hours to decide once a clip starts earning.`}
              action={
                summary ? (
                  <Button variant="secondary" onClick={() => setStatus("approved")}>
                    See approved clips
                  </Button>
                ) : undefined
              }
            />
          )}
        </div>
      ) : (
        <>
        <h2 className="sr-only">{`${status[0].toUpperCase()}${status.slice(1)} clips`}</h2>
        <ul aria-label={`${status[0].toUpperCase()}${status.slice(1)} clips`} className="flex flex-col">
          <AnimatePresence initial={false}>
            {shown.map((clip) => (
              <motion.li
                key={clip.id}
                layout={reduceMotion ? false : "position"}
                exit={reduceMotion ? undefined : { opacity: 0, height: 0, paddingBottom: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
                className="overflow-hidden pb-4"
              >
                <ReviewCard
                  clip={clip}
                  now={now}
                  headingRef={(el) => {
                    if (el) headings.current.set(clip.id, el);
                    else headings.current.delete(clip.id);
                  }}
                  onPlay={sampleClip}
                  onOpenPlayer={() => setPlaying(clip)}
                  onOpenTikTok={() => toast("Sample clip", { description: "Real clips open on TikTok from here." })}
                  onApprove={() => decide([clip], { kind: "approved" })}
                  onReject={() => setRejecting(clip)}
                  onFlag={() => setFlagging(clip)}
                  onBlock={() => setBlocking(clip)}
                  onReport={() => setReporting(clip)}
                />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        </>
      )}

      <RejectDialog
        open={rejecting !== null}
        onOpenChange={(open) => !open && setRejecting(null)}
        creatorName={rejecting ? `@${rejecting.handle}` : ""}
        rules={rejecting?.rules ?? []}
        onReject={(picked, note) => {
          if (rejecting) decide([rejecting], { kind: "rejected", picked, note: note || undefined });
        }}
      />
      <FlagDialog
        handle={flagging?.handle ?? ""}
        open={flagging !== null}
        onOpenChange={(open) => !open && setFlagging(null)}
        onFlag={() => {
          if (!flagging) return;
          // SAMPLE: the engine opens a check for Clippifi admin and holds the clip's approval and payout (E6).
          setFlagged((f) => [...f, flagging.id]);
          toast.success(`Sent to Clippifi. @${flagging.handle}'s clip's approval and payout wait while we check.`);
        }}
      />
      <BlockDialog
        handle={blocking?.handle ?? ""}
        open={blocking !== null}
        onOpenChange={(open) => !open && setBlocking(null)}
        {...(blocking ? blockImpact(blocking.handle) : { waiting: 0, approved: { count: 0, cents: 0 } })}
        onBlock={() => {
          if (!blocking) return;
          const impact = blockImpact(blocking.handle);
          // A decision on their clips still inside its Undo window is never saved: the block rejects them.
          for (const [key, p] of pending.current) {
            const rest = p.items.filter((i) => i.handle !== blocking.handle);
            if (rest.length === p.items.length) continue;
            if (rest.length === 0) {
              clearTimeout(p.timer);
              pending.current.delete(key);
            } else {
              pending.current.set(key, { ...p, items: rest, ids: rest.map((i) => i.id) });
            }
          }
          // SAMPLE: the engine blocks the creator and posts the reversals (E2).
          setBlocked((b) => [...b, blocking.handle]);
          toast.success(`Blocked @${blocking.handle}.`, {
            description: impact.approved.cents > 0 ? `${formatUSD(impact.approved.cents)} returns to your budget.` : "They can't join your campaigns anymore.",
          });
        }}
      />
      <ReportDialog
        open={reporting !== null}
        onOpenChange={(open) => !open && setReporting(null)}
        onReport={() => {
          // SAMPLE: the engine opens a case for Clippifi with the reason and note (E6).
          toast.success("Reported. Clippifi will review it.");
        }}
      />
      <ClipPlayerDrawer
        clip={playing}
        now={now}
        onClose={() => setPlaying(null)}
        onPlay={sampleClip}
        onApprove={() => {
          if (!playing) return;
          const clip = playing;
          setPlaying(null);
          decide([clip], { kind: "approved" });
        }}
        onReject={() => {
          if (!playing) return;
          const clip = playing;
          setPlaying(null);
          setRejecting(clip);
        }}
      />
    </div>
  );
}
