"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { CreatorsList } from "@/components/app/analytics-lists";
import { AnalyticsFilterBar, Cover, useAnalyticsFilters } from "@/components/app/brand-analytics-view";
import { spanLabel } from "@/components/app/date-range-picker";
import { EmptyState } from "@/components/app/empty-state";
import { HeaderAction } from "@/components/app/header-action";
import { FILTER_GAP, PageHeader } from "@/components/app/page-header";
import { BlockDialog } from "@/components/app/review-dialogs";
import { SampleNotice } from "@/components/app/sample-notice";
import { COMPACT, DOLLARS, StatTile, StatTiles } from "@/components/app/stat-tile";
import { UserAvatar } from "@/components/app/user-avatar";
import { Download, Users } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTabState } from "@/hooks/use-tab-state";
import type { AnalyticsPageData } from "@/lib/analytics-data";
import { type CreatorRow, filtersQuery } from "@/lib/analytics-lists";
import { addDays } from "@/lib/date-range";
import { formatCompact } from "@/lib/format";
import { blockImpact } from "@/lib/review";
import { cn } from "@/lib/utils";

/** Posted within this many days counts as active. */
const ACTIVE_DAYS = 14;
const TABS = ["all", "active", "blocked"] as const;
type Tab = (typeof TABS)[number];

/** The clips Submissions knows (any status): names for blocked creators, and what a block would do. */
export type CreatorReviewClip = { handle: string; creatorName: string; status: string; decidedAt: string | null; soFarCents: number };

/**
 * Creators (brand nav, Manage): everyone with clips in your campaigns, with their numbers, as All /
 * Active / Blocked. Same filters as Analytics (all time by default). A creator opens a panel with
 * their clips and Block / Unblock. Blocks are shared with Submissions (same saved list).
 */
export function CreatorsPage({ data, reviewClips, now }: { data: AnalyticsPageData; reviewClips: CreatorReviewClip[]; now: string }) {
  const { pending, filters, setFilters } = useAnalyticsFilters("all");
  const [{ tab, creator }, setView] = useQueryStates(
    { tab: parseAsStringLiteral(TABS).withDefault("all"), creator: parseAsString },
    { history: "replace" },
  );
  // SAMPLE: the same list Submissions blocks into; the engine saves it (E2).
  const [blocked, setBlocked] = useTabState<string[]>("clippifi:submissions:blocked", []);
  const [blocking, setBlocking] = useState<string | null>(null);
  const query = filtersQuery(data.filters, "all");

  const activeSince = addDays(data.today, -(ACTIVE_DAYS - 1));
  const rows: CreatorRow[] = data.creators.map((r) => ({ ...r, blocked: blocked.includes(r.handle) }));
  // Blocked creators with no counted clips in these filters still belong on the Blocked tab.
  for (const handle of blocked) {
    if (rows.some((r) => r.handle === handle)) continue;
    const name = reviewClips.find((c) => c.handle === handle)?.creatorName ?? handle;
    rows.push({ handle, name, clips: 0, views: 0, viewsPerClip: 0, spentCents: 0, ecpmCents: null, engagementRate: null, blocked: true });
  }
  const isActive = (r: CreatorRow) => !r.blocked && r.lastPostedDay !== undefined && r.lastPostedDay >= activeSince;
  const byTab: Record<Tab, CreatorRow[]> = {
    all: rows.filter((r) => !r.blocked || r.clips > 0),
    active: rows.filter(isActive),
    blocked: rows.filter((r) => r.blocked),
  };

  const open = rows.find((r) => r.handle === creator) ?? null;
  const block = (handle: string) => {
    setBlocked((list) => (list.includes(handle) ? list : [...list, handle]));
    toast.success(`@${handle} blocked`, { action: { label: "Undo", onClick: () => setBlocked((list) => list.filter((h) => h !== handle)) } });
  };
  const unblock = (handle: string) => {
    setBlocked((list) => list.filter((h) => h !== handle));
    toast.success(`@${handle} can join your campaigns again`);
  };

  const tabs = (
    <Tabs value={tab} onValueChange={(v) => setView({ tab: v === "all" ? null : (v as Tab) })} className="shrink-0">
      <TabsList variant="segmented" aria-label="Which creators">
        <TabsTrigger value="all">
          All <span data-count>{byTab.all.length}</span>
        </TabsTrigger>
        <TabsTrigger value="active" title={`Posted in the last ${ACTIVE_DAYS} days`}>
          Active <span data-count>{byTab.active.length}</span>
        </TabsTrigger>
        <TabsTrigger value="blocked">
          Blocked <span data-count>{byTab.blocked.length}</span>
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );

  const tabEmpty =
    tab === "blocked" ? (
      <Empty title="No blocked creators" text="Creators you block show here, so you can unblock them." />
    ) : tab === "active" ? (
      <Empty title="No one posted lately" text={`Creators who posted in the last ${ACTIVE_DAYS} days show here.`} />
    ) : data.range.allTime ? (
      <Empty title="No creators yet" text="Creators show here once they post clips for your campaigns." />
    ) : (
      <Empty
        title="Nothing in this range"
        text={`No clips counted between ${spanLabel(data.range.from, data.range.to)}.`}
        action={
          <Button variant="outline" onClick={() => setFilters({ range: null, from: null, to: null })}>
            Show all time
          </Button>
        }
      />
    );

  return (
    <div className={cn("flex flex-col", FILTER_GAP)}>
      <PageHeader title="Creators" aside={data.campaigns.length > 0 ? <AnalyticsFilterBar data={data} filters={filters} setFilters={setFilters} defaultRange="all" compare={false} /> : undefined}>
        <SampleNotice />
      </PageHeader>
      {data.campaigns.length > 0 && (
        <HeaderAction>
          <Button size="sm" asChild>
            <a href={`/b/creators/export${query}`} download title="Export CSV">
              <Download />
              <span className="max-sm:sr-only">Export</span>
            </a>
          </Button>
        </HeaderAction>
      )}

      <div className={cn("transition-opacity", pending && "pointer-events-none opacity-60")} aria-busy={pending}>
        {data.campaigns.length === 0 ? (
          <Empty
            title="No creators yet"
            text="Creators who join your campaigns show here."
            action={
              <Button variant="brand" asChild>
                <Link href="/b/campaigns/new">New campaign</Link>
              </Button>
            }
          />
        ) : (
          <CreatorsList rows={byTab[tab]} tabs={tabs} empty={tabEmpty} resetKey={`${query}|${tab}`} onOpen={(handle) => setView({ creator: handle }, { history: "push" })} />
        )}
      </div>

      <CreatorPanel
        row={open}
        clips={open ? data.videos.filter((v) => v.handle === open.handle) : []}
        onClose={() => setView({ creator: null })}
        onBlock={() => open && setBlocking(open.handle)}
        onUnblock={() => open && unblock(open.handle)}
      />
      {blocking && (
        <BlockDialog
          handle={blocking}
          open
          onOpenChange={(o) => !o && setBlocking(null)}
          {...blockImpact(reviewClips, blocking, new Date(now))}
          onBlock={() => block(blocking)}
        />
      )}
    </div>
  );
}

function Empty({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-card bg-surface">
      <EmptyState icon={<Users />} title={title} description={text} action={action} />
    </div>
  );
}

/** One creator: their numbers, their clips here (best first), and Block / Unblock. Side sheet; phones a drawer. */
function CreatorPanel({
  row,
  clips,
  onClose,
  onBlock,
  onUnblock,
}: {
  row: CreatorRow | null;
  clips: AnalyticsPageData["videos"];
  onClose: () => void;
  onBlock: () => void;
  onUnblock: () => void;
}) {
  const isMobile = useIsMobile();
  if (!row) return null;
  const title = (
    <span className="flex min-w-0 items-center gap-3">
      <UserAvatar user={{ name: row.handle, image: row.image ?? null }} className="size-10" />
      <span className="flex min-w-0 flex-col">
        <span className="flex items-center gap-1.5 truncate">
          {row.name}
          {row.blocked && <Badge variant="destructive">Blocked</Badge>}
        </span>
      </span>
    </span>
  );
  const body = (
    <div className="flex flex-col gap-4">
      <StatTiles columns={2} variant="inset">
        <StatTile label="Views" value={row.views} format={COMPACT} />
        <StatTile label="Spend" value={row.spentCents / 100} format={DOLLARS} />
        <StatTile label="Clips" value={row.clips} />
        <StatTile label="eCPM" value={row.ecpmCents === null ? null : row.ecpmCents / 100} format={DOLLARS} />
      </StatTiles>
      {clips.length > 0 && (
        <section aria-label="Their clips" className="flex flex-col gap-2">
          <h3 className="text-small font-medium text-muted">Their clips</h3>
          <ul className="flex flex-col gap-1">
            {clips.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-inner px-1 py-1.5">
                <Cover hue={c.coverHue} />
                <span className="min-w-0 flex-1 truncate text-small font-medium">{c.title}</span>
                <span className="shrink-0 text-small font-semibold tabular-nums">{formatCompact(c.views)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" asChild>
          <Link href={`/b/submissions?q=${encodeURIComponent(row.handle)}`}>Open in Submissions</Link>
        </Button>
        {row.blocked ? (
          <Button variant="secondary" onClick={onUnblock}>
            Unblock
          </Button>
        ) : (
          <Button variant="destructive" onClick={onBlock}>
            Block
          </Button>
        )}
      </div>
    </div>
  );
  const subtitle = `@${row.handle}`;

  if (isMobile) {
    return (
      <Drawer open onOpenChange={(o) => !o && onClose()}>
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>{subtitle}</DrawerDescription>
          </DrawerHeader>
          <div className="max-h-[70vh] overflow-y-auto px-4 pb-6">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="pe-8">{title}</SheetTitle>
          <SheetDescription>{subtitle}</SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto px-4 pb-6">{body}</div>
      </SheetContent>
    </Sheet>
  );
}
