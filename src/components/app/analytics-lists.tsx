"use client";

import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useEffect, useRef } from "react";
import { Cover } from "@/components/app/brand-analytics-view";
import { dayMonth } from "@/components/app/date-range-picker";
import { EmptyState } from "@/components/app/empty-state";
import { PinnedToolbar } from "@/components/app/header-action";
import { FILTER_GAP } from "@/components/app/page-header";
import { UserAvatar } from "@/components/app/user-avatar";
import { ChevronLeft, ChevronRight, Search } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  CLIP_SORT_LABEL,
  CLIP_SORTS,
  type ClipRow,
  CREATOR_SORT_LABEL,
  CREATOR_SORTS,
  type CreatorRow,
  ENGAGEMENT_FLOOR,
  matches,
  pageOf,
  sortClips,
  sortCreators,
} from "@/lib/analytics-lists";
import { formatCompact, formatUSD } from "@/lib/format";
import { cn } from "@/lib/utils";

const usd = (cents: number | null) => (cents === null ? "—" : formatUSD(cents));
const pct = (share: number | null) => (share === null ? "—" : `${(share * 100).toFixed(1)}%`);

/** Search, sort and page in the address. `prefix` keeps two lists on one page apart (campaign page: "c"). */
function useListState<S extends string>(sorts: readonly S[], fallback: S, prefix: string, resetKey: string) {
  const [state, setState] = useQueryStates(
    { q: parseAsString.withDefault(""), sort: parseAsStringLiteral(sorts).withDefault(fallback), page: parseAsInteger.withDefault(1) },
    { history: "replace", urlKeys: prefix ? { q: `${prefix}q`, sort: `${prefix}sort`, page: `${prefix}page` } : {} },
  );
  // New filters or dates: back to the first page.
  const lastKey = useRef(resetKey);
  useEffect(() => {
    if (lastKey.current === resetKey) return;
    lastKey.current = resetKey;
    setState({ page: null });
  }, [resetKey, setState]);
  return [state, setState] as const;
}

function Toolbar<S extends string>({
  query,
  onQuery,
  placeholder,
  sort,
  sorts,
  labels,
  onSort,
  under,
  leading,
}: {
  query: string;
  onQuery: (q: string) => void;
  placeholder: string;
  sort: S;
  sorts: readonly S[];
  labels: Record<S, string>;
  onSort: (s: S) => void;
  under?: "bar" | "tabs";
  /** Tabs before the search (Creators: All, Active, Blocked). Phones put them on their own row. */
  leading?: React.ReactNode;
}) {
  return (
    <PinnedToolbar under={under}>
      <div className="flex flex-col gap-2 @3xl/list:flex-row @3xl/list:items-center">
      {leading}
      <div className={cn("flex min-w-0 flex-1 items-center gap-2", leading && "@3xl/list:justify-end")}>
        <InputGroup className="h-10 min-w-0 flex-1 rounded-full border-transparent bg-fill has-[[data-slot=input-group-control]:focus-visible]:bg-surface sm:max-w-80">
          <InputGroupAddon>
            <Search className="text-muted" />
          </InputGroupAddon>
          <InputGroupInput value={query} onChange={(e) => onQuery(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="text-body" />
        </InputGroup>
        <Select value={sort} onValueChange={(v) => onSort(v as S)}>
          <SelectTrigger aria-label="Sort" className="ml-auto w-auto shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {sorts.map((k) => (
              <SelectItem key={k} value={k}>
                {labels[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      </div>
    </PinnedToolbar>
  );
}

function Pager({ info, noun, onPage }: { info: ReturnType<typeof pageOf>; noun: [string, string]; onPage: (page: number) => void }) {
  if (info.pages <= 1) return <p className="text-caption text-muted tabular-nums">{info.total} {info.total === 1 ? noun[0] : noun[1]}</p>;
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3">
      <p className="text-caption text-muted tabular-nums">
        {info.from}–{info.to} of {info.total}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="icon-sm" aria-label="Previous page" disabled={info.page <= 1} onClick={() => onPage(info.page - 1)}>
          <ChevronLeft />
        </Button>
        <span className="text-caption text-muted tabular-nums">
          {info.page} / {info.pages}
        </span>
        <Button variant="secondary" size="icon-sm" aria-label="Next page" disabled={info.page >= info.pages} onClick={() => onPage(info.page + 1)}>
          <ChevronRight />
        </Button>
      </div>
    </nav>
  );
}

function NoMatch({ what, onClear }: { what: string; onClear: () => void }) {
  return (
    <div className="rounded-card bg-surface">
      <EmptyState
        icon={<Search />}
        title={`No ${what} match`}
        description="Try another name or word."
        action={
          <Button variant="secondary" onClick={onClear}>
            Clear search
          </Button>
        }
      />
    </div>
  );
}

/** A label and a number, for the phone cards. */
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="text-caption text-muted">{label}</span>
      <span className="text-small font-semibold tabular-nums">{value}</span>
    </span>
  );
}

/** Photo, name and @handle, with a Blocked tag. */
function Who({ r }: { r: CreatorRow }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <UserAvatar user={{ name: r.handle, image: r.image ?? null }} className="size-8" />
      <span className="flex min-w-0 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-small font-medium">{r.name}</span>
          {r.blocked && (
            <Badge variant="destructive" className="shrink-0">
              Blocked
            </Badge>
          )}
        </span>
        <span className="truncate text-caption text-muted">@{r.handle}</span>
      </span>
    </span>
  );
}

/** A phone card; a button when it opens something. */
function CardShell({ onOpen, children }: { onOpen?: () => void; children: React.ReactNode }) {
  const cls = "flex w-full flex-col gap-3 rounded-card bg-surface p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-focus/50";
  return onOpen ? (
    <button type="button" onClick={onOpen} className={cls}>
      {children}
    </button>
  ) : (
    <div className={cls}>{children}</div>
  );
}

/**
 * Every creator with their numbers: clips, views, views per clip, spend (fee included), eCPM,
 * engagement. A table on wide screens, cards on phones; search, sort and pages in the address.
 */
export function CreatorsList({
  rows,
  prefix = "",
  resetKey = "",
  under,
  tabs,
  empty,
  onOpen,
}: {
  rows: CreatorRow[];
  prefix?: string;
  resetKey?: string;
  under?: "bar" | "tabs";
  /** Tabs shown before the search. */
  tabs?: React.ReactNode;
  /** Shown when there are no rows at all (before any search). */
  empty?: React.ReactNode;
  /** Opens a creator (their panel). Rows become buttons. */
  onOpen?: (handle: string) => void;
}) {
  const [{ q, sort, page }, set] = useListState(CREATOR_SORTS, "views", prefix, resetKey);
  const found = sortCreators(
    rows.filter((r) => matches(q, [r.name, r.handle])),
    sort,
  );
  const info = pageOf(found, page);
  // Engagement isn't known everywhere (the campaign page): no column of dashes.
  const engagement = rows.some((r) => r.engagementRate !== null);
  const campaigns = rows.some((r) => r.campaigns !== undefined);
  const eng = (r: CreatorRow) => (r.totalViews !== undefined && r.totalViews < ENGAGEMENT_FLOOR ? "—" : pct(r.engagementRate));
  return (
    <div className={cn("@container/list flex flex-col", FILTER_GAP)}>
      <Toolbar query={q} onQuery={(v) => set({ q: v || null, page: null })} placeholder="Search creators" sort={sort} sorts={engagement ? CREATOR_SORTS : CREATOR_SORTS.filter((k) => k !== "engagement")} labels={CREATOR_SORT_LABEL} onSort={(v) => set({ sort: v === "views" ? null : v, page: null })} under={under} leading={tabs} />
      {rows.length === 0 && empty ? (
        empty
      ) : found.length === 0 ? (
        <NoMatch what="creators" onClear={() => set({ q: null, page: null })} />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-card bg-surface @3xl/list:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Creator</TableHead>
                  {campaigns && <TableHead className="text-right">Campaigns</TableHead>}
                  <TableHead className="text-right">Clips</TableHead>
                  <TableHead className="text-right">Views</TableHead>
                  <TableHead className="text-right">Views per clip</TableHead>
                  <TableHead className="text-right">Spend</TableHead>
                  <TableHead className="text-right">eCPM</TableHead>
                  {engagement && <TableHead className="text-right">Engagement</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {info.rows.map((r) => (
                  <TableRow key={r.handle} className={cn(onOpen && "cursor-pointer")} onClick={onOpen ? () => onOpen(r.handle) : undefined}>
                    <TableCell>
                      {onOpen ? (
                        <button type="button" onClick={() => onOpen(r.handle)} className="w-full rounded-inner text-left outline-none focus-visible:ring-2 focus-visible:ring-focus/50">
                          <Who r={r} />
                        </button>
                      ) : (
                        <Who r={r} />
                      )}
                    </TableCell>
                    {campaigns && <TableCell className="text-right tabular-nums">{r.campaigns ?? "—"}</TableCell>}
                    <TableCell className="text-right tabular-nums">{r.clips}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatCompact(r.views)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCompact(r.viewsPerClip)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatUSD(r.spentCents)}</TableCell>
                    <TableCell className="text-right tabular-nums">{usd(r.ecpmCents)}</TableCell>
                    {engagement && <TableCell className="text-right tabular-nums">{eng(r)}</TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="flex flex-col gap-2 @3xl/list:hidden">
            {info.rows.map((r) => (
              <li key={r.handle}>
                <CardShell onOpen={onOpen ? () => onOpen(r.handle) : undefined}>
                <Who r={r} />
                <span className="grid grid-cols-3 gap-3">
                  <Figure label="Views" value={formatCompact(r.views)} />
                  <Figure label="Clips" value={String(r.clips)} />
                  <Figure label="Spend" value={formatUSD(r.spentCents)} />
                  <Figure label="Per clip" value={formatCompact(r.viewsPerClip)} />
                  <Figure label="eCPM" value={usd(r.ecpmCents)} />
                  {engagement && <Figure label="Engagement" value={eng(r)} />}
                </span>
                </CardShell>
              </li>
            ))}
          </ul>
          <Pager info={info} noun={["creator", "creators"]} onPage={(p) => set({ page: p === 1 ? null : p })} />
        </>
      )}
    </div>
  );
}

/** Every clip in range with its numbers; a row opens the clip's detail panel. */
export function ClipsList({ rows, campaignTitles, onOpen, resetKey = "" }: { rows: ClipRow[]; campaignTitles?: Map<string, string>; onOpen: (id: string) => void; resetKey?: string }) {
  const [{ q, sort, page }, set] = useListState(CLIP_SORTS, "views", "", resetKey);
  const found = sortClips(
    rows.filter((r) => matches(q, [r.title, r.creatorName, r.handle, campaignTitles?.get(r.campaignId)])),
    sort,
  );
  const info = pageOf(found, page);
  const eng = (r: ClipRow) => (r.totalViews >= ENGAGEMENT_FLOOR ? pct(r.engagementRate) : "—");
  const tags = (r: ClipRow) => (
    <>
      {r.removed && <span className="rounded-full bg-default px-1.5 py-0.5 text-fine font-medium">Post removed</span>}
      {r.outcome === "waiting" && <span className="rounded-full bg-default px-1.5 py-0.5 text-fine font-medium">Waiting</span>}
    </>
  );
  return (
    <div className={cn("@container/list flex flex-col", FILTER_GAP)}>
      <Toolbar query={q} onQuery={(v) => set({ q: v || null, page: null })} placeholder="Search clips or creators" sort={sort} sorts={CLIP_SORTS} labels={CLIP_SORT_LABEL} onSort={(v) => set({ sort: v === "views" ? null : v, page: null })} />
      {found.length === 0 ? (
        <NoMatch what="clips" onClear={() => set({ q: null, page: null })} />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-card bg-surface @3xl/list:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Clip</TableHead>
                  {campaignTitles && <TableHead>Campaign</TableHead>}
                  <TableHead>Posted</TableHead>
                  <TableHead className="text-right">Views</TableHead>
                  <TableHead className="text-right">Engagement</TableHead>
                  <TableHead className="text-right">Spend</TableHead>
                  <TableHead className="text-right">eCPM</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {info.rows.map((r) => (
                  <TableRow key={r.id} className="cursor-pointer" onClick={() => onOpen(r.id)}>
                    <TableCell className="max-w-80">
                      <button type="button" onClick={() => onOpen(r.id)} className="flex w-full min-w-0 items-center gap-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-focus/50 rounded-inner">
                        <Cover hue={r.coverHue} />
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-small font-medium">{r.title}</span>
                          <span className="flex items-center gap-1.5 truncate text-caption text-muted">
                            {r.creatorName}
                            {tags(r)}
                          </span>
                        </span>
                      </button>
                    </TableCell>
                    {campaignTitles && <TableCell className="max-w-48 truncate text-small text-muted">{campaignTitles.get(r.campaignId)}</TableCell>}
                    <TableCell className="text-small text-muted tabular-nums">{dayMonth(r.postedDay)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatCompact(r.views)}</TableCell>
                    <TableCell className="text-right tabular-nums">{eng(r)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatUSD(r.spentCents)}</TableCell>
                    <TableCell className="text-right tabular-nums">{usd(r.ecpmCents)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="flex flex-col gap-2 @3xl/list:hidden">
            {info.rows.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => onOpen(r.id)} className="flex w-full flex-col gap-3 rounded-card bg-surface p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-focus/50">
                  <span className="flex min-w-0 items-center gap-3">
                    <Cover hue={r.coverHue} />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-small font-medium">{r.title}</span>
                      <span className="flex items-center gap-1.5 truncate text-caption text-muted">
                        {r.creatorName} · {dayMonth(r.postedDay)}
                        {tags(r)}
                      </span>
                    </span>
                  </span>
                  <span className="grid grid-cols-4 gap-3">
                    <Figure label="Views" value={formatCompact(r.views)} />
                    <Figure label="Eng." value={eng(r)} />
                    <Figure label="Spend" value={formatUSD(r.spentCents)} />
                    <Figure label="eCPM" value={usd(r.ecpmCents)} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Pager info={info} noun={["clip", "clips"]} onPage={(p) => set({ page: p === 1 ? null : p })} />
        </>
      )}
    </div>
  );
}
