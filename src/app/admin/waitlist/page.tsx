import type { Metadata } from "next";
import { WaitlistView, type WaitlistRowData } from "@/components/app/admin/waitlist-view";
import { requireAdmin } from "@/server/admin";
import { countWaitlist, listWaitlist } from "@/server/admin-waitlist";
import { BRAND_MODE, PRIVATE_BETA } from "@/server/access";
import { db } from "@/server/db";
import { WAITLIST_ROLES, WAITLIST_TABS } from "@/lib/admin-waitlist";
import { simulateLoading } from "@/server/simulate-loading";

export const metadata: Metadata = { title: "Waitlist" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// Admin › Waitlist (admin plan §5). Filters live in the address (nuqs on the client), so
// Back, reload and shared links keep them; the list and counts come from the server.
export default async function WaitlistPage({ searchParams }: PageProps<"/admin/waitlist">) {
  await simulateLoading();
  const { user } = await requireAdmin();
  const sp = await searchParams;
  const tab = WAITLIST_TABS.find((t) => t === one(sp.tab)) ?? "waiting";
  const role = WAITLIST_ROLES.find((r) => r === one(sp.role)) ?? "all";
  const q = (one(sp.q) ?? "").slice(0, 100);
  const sort = one(sp.sort) === "oldest" ? "oldest" : "newest";
  const cursor = one(sp.cursor) ?? null;
  const sinceRaw = one(sp.since);
  const since = sinceRaw && !Number.isNaN(Date.parse(sinceRaw)) ? new Date(sinceRaw) : null;

  const now = new Date();
  const [list, counts] = await Promise.all([
    listWaitlist(db, { tab, role, q, sort, cursor, since }, now),
    countWaitlist(db, { role, q }),
  ]);
  const rows: WaitlistRowData[] = list.rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    invitedAt: r.invitedAt?.toISOString() ?? null,
  }));

  return (
    <WaitlistView
      rows={rows}
      counts={counts}
      nextCursor={list.nextCursor}
      me={user.email}
      privateBeta={PRIVATE_BETA}
      brandsOpen={BRAND_MODE}
    />
  );
}
