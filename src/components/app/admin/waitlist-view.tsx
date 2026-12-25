"use client";

import { FILTER_GAP } from "@/components/app/page-header";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { InviteNextDialog } from "@/components/app/admin/invite-next-dialog";
import { EmptyState } from "@/components/app/empty-state";
import { FormField, textareaClass } from "@/components/app/form-field";
import { HeaderAction, PinnedToolbar, StickyTabs } from "@/components/app/header-action";
import { Notice } from "@/components/app/notice";
import { PageHeader } from "@/components/app/page-header";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { Close, Download, MoreHorizontal, Search, Send, Spinner, UserMinus, Users } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useTabState } from "@/hooks/use-tab-state";
import { inviteOneAction, markSeenAction, resendAction, revokeAction } from "@/app/actions/admin-waitlist";
import {
  STATUS_LABEL,
  TAB_LABEL,
  WAITLIST_ROLES,
  WAITLIST_TABS,
  type WaitlistRoleFilter,
  type WaitlistStatus,
  type WaitlistTab,
} from "@/lib/admin-waitlist";
import { formatAge, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export type WaitlistRowData = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: WaitlistStatus;
  createdAt: string;
  invitedAt: string | null;
  invitedBy: string | null;
  emailFailed: boolean;
};
type Counts = Record<WaitlistStatus, number> & { all: number };
type ServerRow = Omit<WaitlistRowData, "createdAt" | "invitedAt"> & { createdAt: Date | string; invitedAt: Date | string | null };

const ROLE_LABEL: Record<WaitlistRoleFilter, string> = { all: "All", creator: "Creators", brand: "Brands" };
const toData = (r: ServerRow): WaitlistRowData => ({
  ...r,
  createdAt: new Date(r.createdAt).toISOString(),
  invitedAt: r.invitedAt ? new Date(r.invitedAt).toISOString() : null,
});

// "New since your last visit": one markSeen call per page load (a reload is a visit; a filter
// change is not). The previous visit time is kept for this load, so re-renders reuse it.
const seenCalls = new Map<number, Promise<string | null>>();
function useLastVisit() {
  const [seen, setSeen] = useTabState<{ load: number; since: string | null }>("clippifi:admin:waitlist-seen", { load: 0, since: null });
  useEffect(() => {
    const load = Math.round(performance.timeOrigin);
    if (seen.load === load) return;
    if (!seenCalls.has(load)) seenCalls.set(load, markSeenAction());
    seenCalls.get(load)!.then((since) => setSeen({ load, since }));
  }, [seen.load, setSeen]);
  return seen.since;
}

export function WaitlistView({
  rows: serverRows,
  counts: serverCounts,
  nextCursor,
  me,
  privateBeta,
  brandsOpen,
}: {
  rows: WaitlistRowData[];
  counts: Counts;
  nextCursor: string | null;
  me: string;
  privateBeta: boolean;
  brandsOpen: boolean;
}) {
  const router = useRouter();
  const [isLoading, startLoading] = useTransition();
  const [filters, setFilters] = useQueryStates(
    {
      tab: parseAsStringLiteral(WAITLIST_TABS).withDefault("waiting"),
      role: parseAsStringLiteral(WAITLIST_ROLES).withDefault("all"),
      q: parseAsString.withDefault(""),
      sort: parseAsStringLiteral(["newest", "oldest"] as const).withDefault("newest"),
      cursor: parseAsString,
      since: parseAsString,
    },
    { shallow: false, startTransition: startLoading },
  );
  const lastVisit = useLastVisit();

  // After an action the row updates at once, or leaves when it no longer belongs in this tab.
  // The page then refetches, so the list always ends up matching the database.
  const [changed, setChanged] = useState({ source: serverRows, byId: new Map<string, WaitlistRowData>() });
  if (changed.source !== serverRows) setChanged({ source: serverRows, byId: new Map() });
  const rows = serverRows
    .map((r) => (changed.source === serverRows ? changed.byId.get(r.id) : undefined) ?? r)
    .filter((r) => filters.tab === "all" || r.status === filters.tab || !changed.byId.has(r.id));
  const [counted, setCounted] = useState({ source: serverCounts, counts: serverCounts });
  if (counted.source !== serverCounts) setCounted({ source: serverCounts, counts: serverCounts });
  const counts = counted.counts;
  const setCounts = (c: Counts) => setCounted({ source: serverCounts, counts: c });
  const view = { role: filters.role, q: filters.q };

  function applyRows(updated: ServerRow[]) {
    setChanged((s) => {
      const byId = new Map(s.byId);
      for (const r of updated) byId.set(r.id, toData(r));
      return { ...s, byId };
    });
    router.refresh();
  }

  // Search: typed text goes to the address after a pause.
  const [query, setQuery] = useState(filters.q);
  const typing = useRef<ReturnType<typeof setTimeout> | null>(null);
  function onSearch(value: string) {
    setQuery(value);
    if (typing.current) clearTimeout(typing.current);
    typing.current = setTimeout(() => setFilters({ q: value.trim() || null, cursor: null }), 300);
  }

  const newCount = lastVisit ? rows.filter((r) => r.createdAt > lastVisit).length : 0;
  const filtered = Boolean(filters.q || filters.role !== "all" || filters.since);
  const exportHref = `/admin/waitlist/export?${new URLSearchParams({ tab: filters.tab, role: filters.role, q: filters.q })}`;
  const total = counts[filters.tab];

  return (
    <div className={cn("flex flex-col", FILTER_GAP)}>
      {privateBeta && (
        <HeaderAction>
          <InviteNextDialog
            presetRole={filters.role === "all" ? null : filters.role}
            brandsOpen={brandsOpen}
            view={view}
            onDone={(updated, c) => {
              applyRows(updated);
              setCounts(c);
            }}
          />
        </HeaderAction>
      )}

      <div className="flex flex-col gap-1.5">
        <div className="flex items-end justify-between gap-3">
          <PageHeader title="Waitlist" info="People who joined on clippifi.com. Invite adds them to the private beta and emails them." />
          {/* Export downloads exactly what the tabs, role and search show. A quiet page action on the title row: the top bar keeps only the main one. */}
          <Button variant="ghost" size="sm" disabled={total === 0} asChild={total > 0} className="h-9 shrink-0">
            {total > 0 ? (
              <a href={exportHref} download aria-label="Export CSV">
                <Download />
                Export
              </a>
            ) : (
              <>
                <Download />
                Export
              </>
            )}
          </Button>
        </div>
        {/* Quiet line, only when new people joined since this admin last looked. */}
        {lastVisit && newCount > 0 && (
          <p className="text-small text-muted">
            <span className="font-medium text-foreground">{newCount} new</span> since {formatDate(new Date(lastVisit))}{" "}
            {filters.since ? (
              <button type="button" className="font-medium text-foreground underline underline-offset-4" onClick={() => setFilters({ since: null, cursor: null })}>
                Show all
              </button>
            ) : (
              <button type="button" className="font-medium text-foreground underline underline-offset-4" onClick={() => setFilters({ since: lastVisit, cursor: null })}>
                Show new
              </button>
            )}
          </p>
        )}
        {!privateBeta && <Notice title="Private beta off.">Anyone can sign in.</Notice>}
      </div>

      <StickyTabs>
        <Tabs value={filters.tab} onValueChange={(v) => setFilters({ tab: v as WaitlistTab, cursor: null })}>
          <TabsList aria-label="Status">
            {WAITLIST_TABS.map((t) => (
              <TabsTrigger key={t} value={t}>
                {TAB_LABEL[t]} <span data-count>{counts[t]}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </StickyTabs>

      <PinnedToolbar under="tabs">
        <div className="flex flex-wrap items-center gap-2">
          <InputGroup className="h-10 min-w-0 flex-1 basis-56 rounded-full border-transparent bg-fill has-[[data-slot=input-group-control]:focus-visible]:border-focus has-[[data-slot=input-group-control]:focus-visible]:bg-surface has-[[data-slot=input-group-control]:focus-visible]:ring-focus/25 sm:max-w-80">
            <InputGroupAddon>
              <Search className="text-muted" />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(e) => onSearch(e.target.value)}
              type="search"
              autoComplete="off"
              placeholder="Search name or email"
              aria-label="Search the waitlist"
              className="text-body"
            />
            {query && (
              <InputGroupAddon align="inline-end">
                <button type="button" aria-label="Clear search" onClick={() => onSearch("")} className="rounded-full p-1 text-muted hover:text-foreground">
                  <Close className="size-4" />
                </button>
              </InputGroupAddon>
            )}
          </InputGroup>
          <div className="sm:ml-auto">
            <Tabs value={filters.role} onValueChange={(v) => setFilters({ role: v as WaitlistRoleFilter, cursor: null })}>
              <TabsList variant="segmented" aria-label="Role">
                {WAITLIST_ROLES.map((r) => (
                  <TabsTrigger key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </div>
      </PinnedToolbar>

      <section aria-busy={isLoading} className={cn("@container/wl transition-opacity", isLoading && "opacity-60")}>
        {rows.length === 0 ? (
          <div className="rounded-card bg-surface">
            {filtered ? (
              <EmptyState
                icon={<Search />}
                title="No one here."
                description="Nobody matches this search or filter."
                action={
                  <Button variant="secondary" onClick={() => { setQuery(""); setFilters({ q: null, role: null, since: null, cursor: null }); }}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<Users />}
                title={filters.tab === "waiting" && counts.all === 0 ? "No one on the waitlist yet." : `No one ${TAB_LABEL[filters.tab].toLowerCase()}.`}
                description="People who join on clippifi.com show up here."
              />
            )}
          </div>
        ) : (
          <>
            <DesktopTable rows={rows} lastVisit={lastVisit} me={me} privateBeta={privateBeta} brandsOpen={brandsOpen} view={view} onChanged={applyRows} setCounts={setCounts} />
            <PhoneCards rows={rows} lastVisit={lastVisit} me={me} privateBeta={privateBeta} brandsOpen={brandsOpen} view={view} onChanged={applyRows} setCounts={setCounts} />
          </>
        )}
        {(nextCursor || filters.cursor) && (
          <div className="mt-4 flex justify-center gap-2">
            {filters.cursor && (
              <Button variant="secondary" onClick={() => setFilters({ cursor: null })}>
                First page
              </Button>
            )}
            {nextCursor && (
              <Button variant="secondary" onClick={() => setFilters({ cursor: nextCursor })}>
                Next 50
              </Button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

type RowsProps = {
  rows: WaitlistRowData[];
  lastVisit: string | null;
  me: string;
  privateBeta: boolean;
  brandsOpen: boolean;
  view: { role: WaitlistRoleFilter; q: string };
  onChanged: (rows: ServerRow[]) => void;
  setCounts: (c: Counts) => void;
};

function StatusChip({ row }: { row: WaitlistRowData }) {
  if (row.emailFailed) return <Badge variant="warning">Email didn&apos;t send</Badge>;
  const variant = row.status === "approved" ? "success" : row.status === "invited" ? "outline" : "secondary";
  return <Badge variant={variant}>{STATUS_LABEL[row.status]}</Badge>;
}

function NewDot({ row, lastVisit, reserve = true }: { row: WaitlistRowData; lastVisit: string | null; reserve?: boolean }) {
  const isNew = Boolean(lastVisit && row.createdAt > lastVisit);
  if (!reserve && !isNew) return null;
  return (
    <span className="inline-flex w-2.5 shrink-0 justify-center">
      {isNew && (
        <>
          <span aria-hidden className="size-2 rounded-full bg-foreground" />
          <span className="sr-only">New</span>
        </>
      )}
    </span>
  );
}

function InvitedLine({ row }: { row: WaitlistRowData }) {
  if (row.status !== "invited" || !row.invitedBy) return null;
  const who = row.invitedBy.split("@")[0];
  return (
    <span className="block truncate text-caption text-muted">
      Invited by {who}
      {row.invitedAt ? ` · ${formatAge(new Date(row.invitedAt)) === "now" ? "just now" : formatAge(new Date(row.invitedAt))}` : ""}
    </span>
  );
}

function RowActions({ row, me, privateBeta, brandsOpen, view, onChanged, setCounts, roomy = false }: Omit<RowsProps, "rows" | "lastVisit"> & { row: WaitlistRowData; roomy?: boolean }) {
  // Phone cards get thumb-sized (44px) buttons; the desktop table keeps them compact.
  const size = roomy ? "default" : "sm";
  const [busy, setBusy] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const brandClosed = row.role === "brand" && !brandsOpen;

  async function run(action: () => ReturnType<typeof inviteOneAction>, success: string) {
    setBusy(true);
    try {
      const r = await action();
      if (!r.ok) return toast.error(r.message);
      setCounts(r.counts);
      onChanged(r.rows);
      if (r.emailFailed) toast.error("Invited, but the email didn't send. Resend it from Invited.");
      else if (r.skipped && !r.invited) toast.info("Already had access: no email sent.");
      else toast.success(success);
    } catch {
      toast.error("Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const noAccess = row.status === "waiting" || row.status === "removed";
  const canRevoke = privateBeta && !noAccess && row.email.toLowerCase() !== me.toLowerCase();
  let main: React.ReactNode = null;
  if (noAccess && privateBeta) {
    main = brandClosed ? (
      <Badge variant="secondary">Brands not open</Badge>
    ) : (
      <Button variant="secondary" size={size} disabled={busy} onClick={() => run(() => inviteOneAction(row.id, view), "Invited")} className="min-w-[5.5rem]">
        {busy ? <Spinner className="animate-spin" /> : <Send />}
        Invite
      </Button>
    );
  } else if (row.emailFailed) {
    main = (
      <Button variant="secondary" size={size} disabled={busy} onClick={() => run(() => resendAction(row.id, view), "Email sent")} className="min-w-[5.5rem]">
        {busy ? <Spinner className="animate-spin" /> : <Send />}
        Resend
      </Button>
    );
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <div className="flex min-w-[5.5rem] justify-end">{main}</div>
      <div className={roomy ? "w-11" : "w-8"}>
        {canRevoke && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size={roomy ? "icon" : "icon-sm"} aria-label={`More for ${row.name || row.email}`}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onSelect={() => setRevoking(true)}>
                <UserMinus />
                Revoke access
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <RevokeDialog
        open={revoking}
        onOpenChange={setRevoking}
        row={row}
        view={view}
        onRevoked={(r, c) => {
          setCounts(c);
          onChanged([r]);
        }}
      />
    </div>
  );
}

function RevokeDialog({
  open,
  onOpenChange,
  row,
  view,
  onRevoked,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: WaitlistRowData;
  view: { role: WaitlistRoleFilter; q: string };
  onRevoked: (row: ServerRow, counts: Counts) => void;
}) {
  const id = useId();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      setReason("");
      setError(undefined);
    }
  };
  async function revoke() {
    setBusy(true);
    try {
      const r = await revokeAction(row.id, reason, view);
      if (!r.ok) return setError(r.message);
      toast.success("Access revoked");
      close(false);
      // The dialog lives in the row, so let it close before the row leaves.
      setTimeout(() => onRevoked(r.row, r.counts), 200);
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={close}
      title="Revoke access?"
      description={`${row.name?.trim() || row.email} loses access right away.`}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => close(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={revoke} disabled={busy || !reason.trim()}>
            {busy && <Spinner className="animate-spin" />}
            Revoke access
          </Button>
        </div>
      }
    >
      <FormField label="Reason" htmlFor={id} help="Kept in the admin log." error={error}>
        <Textarea
          id={id}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={300}
          rows={2}
          placeholder="Why are you revoking access?"
          className={textareaClass}
        />
      </FormField>
    </ResponsiveDialog>
  );
}

function DesktopTable(props: RowsProps) {
  return (
    <div className="hidden overflow-hidden rounded-card bg-surface @3xl/wl:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-6" />
            <TableHead>Name</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Signed up</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {props.rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="pr-0">
                <NewDot row={row} lastVisit={props.lastVisit} />
              </TableCell>
              <TableCell className="max-w-80">
                <span className="block truncate font-medium">{row.name?.trim() || "No name"}</span>
                <span className="block truncate text-caption text-muted">{row.email}</span>
              </TableCell>
              <TableCell className="capitalize">{row.role}</TableCell>
              <TableCell className="tabular-nums">{formatDate(new Date(row.createdAt))}</TableCell>
              <TableCell>
                <StatusChip row={row} />
                <InvitedLine row={row} />
              </TableCell>
              <TableCell>
                <RowActions row={row} {...props} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function PhoneCards(props: RowsProps) {
  return (
    <ul className="flex flex-col gap-2 @3xl/wl:hidden">
      {props.rows.map((row) => (
        <li key={row.id} className="rounded-card bg-surface p-4">
          <div className="flex items-start gap-2">
            <span className="pt-2 empty:hidden">
              <NewDot row={row} lastVisit={props.lastVisit} reserve={false} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-medium">{row.name?.trim() || "No name"}</span>
                <StatusChip row={row} />
              </div>
              <span className="block truncate text-small text-muted">{row.email}</span>
              <span className="mt-0.5 block text-caption text-muted">
                <span className="capitalize">{row.role}</span> · Signed up {formatDate(new Date(row.createdAt))}
              </span>
              <InvitedLine row={row} />
            </div>
          </div>
          <div className="mt-3 flex justify-end">
            <RowActions row={row} {...props} roomy />
          </div>
        </li>
      ))}
    </ul>
  );
}

