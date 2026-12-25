import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, gt, ilike, inArray, lt, or, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/server/db";
import { adminAudit, adminSeen, betaAllowlist, session, user, waitlist } from "@/server/db/schema";
import type { SendEmail } from "@/server/email";
import { hitIn } from "@/server/rate-limit";
import {
  decodeCursor,
  encodeCursor,
  INVITE_BATCH_MAX,
  INVITE_HOURLY_LIMIT,
  inviteEmail,
  likePattern,
  needsResend,
  PAGE_SIZE,
  type WaitlistRole,
  type WaitlistRoleFilter,
  type WaitlistStatus,
  type WaitlistTab,
} from "@/lib/admin-waitlist";
import { normalizeEmail } from "@/lib/access-rules";

// The admin waitlist's work (admin plan §5, §6b). Every function takes the database and its
// helpers, so tests run it on an in-memory one. Callers check the admin first (requireAdmin).

export type View = { role: WaitlistRoleFilter; q?: string };

export type Deps = {
  db: Database;
  send: SendEmail;
  siteUrl: string;
  dailyCap: number;
  now?: () => Date;
};

export type WaitlistRow = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: WaitlistStatus;
  createdAt: Date;
  invitedAt: Date | null;
  invitedBy: string | null;
  emailFailed: boolean;
};

export type Counts = Record<WaitlistStatus, number> & { all: number };

export type InviteResult =
  | { ok: true; invited: number; skipped: number; emailFailed: number; rows: WaitlistRow[]; counts: Counts }
  | { ok: false; message: string };

/** No access yet: waiting, or removed and let back in on purpose. */
const INVITABLE: string[] = ["waiting", "removed"];

const nowOf = (deps: { now?: () => Date }) => (deps.now ? deps.now() : new Date());

function toRow(r: typeof waitlist.$inferSelect, now: Date): WaitlistRow {
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    role: r.role,
    status: r.status as WaitlistStatus,
    createdAt: r.createdAt,
    invitedAt: r.invitedAt,
    invitedBy: r.invitedBy,
    emailFailed: needsResend(r, now),
  };
}

function filters(opts: { tab: WaitlistTab; role: WaitlistRoleFilter; q?: string; since?: Date | null }): SQL[] {
  const where: SQL[] = [];
  if (opts.tab !== "all") where.push(eq(waitlist.status, opts.tab));
  if (opts.role !== "all") where.push(eq(waitlist.role, opts.role));
  if (opts.q?.trim()) {
    const p = likePattern(opts.q);
    where.push(or(ilike(waitlist.email, p), ilike(waitlist.name, p))!);
  }
  if (opts.since) where.push(gt(waitlist.createdAt, opts.since));
  return where;
}

/** One page of the list, newest or oldest first, after `cursor`. */
export async function listWaitlist(
  db: Database,
  opts: { tab: WaitlistTab; role: WaitlistRoleFilter; q?: string; sort: "newest" | "oldest"; cursor?: string | null; since?: Date | null },
  now = new Date(),
) {
  const where = filters(opts);
  const after = decodeCursor(opts.cursor);
  if (after) {
    const cmp = opts.sort === "newest" ? lt : gt;
    where.push(
      or(cmp(waitlist.createdAt, after.createdAt), and(eq(waitlist.createdAt, after.createdAt), cmp(waitlist.id, after.id)))!,
    );
  }
  const dir = opts.sort === "newest" ? desc : asc;
  const rows = await db
    .select()
    .from(waitlist)
    .where(and(...where))
    .orderBy(dir(waitlist.createdAt), dir(waitlist.id))
    .limit(PAGE_SIZE + 1);
  const page = rows.slice(0, PAGE_SIZE);
  return {
    rows: page.map((r) => toRow(r, now)),
    nextCursor: rows.length > PAGE_SIZE ? encodeCursor(page[page.length - 1]) : null,
  };
}

/** Rows per status, for the tabs. Follows the role filter and search. */
export async function countWaitlist(db: Database, opts: { role: WaitlistRoleFilter; q?: string }): Promise<Counts> {
  const rows = await db
    .select({ status: waitlist.status, n: count() })
    .from(waitlist)
    .where(and(...filters({ tab: "all", role: opts.role, q: opts.q })))
    .groupBy(waitlist.status);
  const counts: Counts = { waiting: 0, invited: 0, approved: 0, removed: 0, all: 0 };
  for (const r of rows) {
    if (r.status in counts) counts[r.status as WaitlistStatus] = r.n;
    counts.all += r.n;
  }
  return counts;
}

/** How many people are still waiting for this role (Invite next N's cap). */
export async function countWaiting(db: Database, role: WaitlistRole) {
  const [r] = await db
    .select({ n: count() })
    .from(waitlist)
    .where(and(eq(waitlist.status, "waiting"), eq(waitlist.role, role)));
  return r?.n ?? 0;
}

/** The oldest waiting people for a role, for the Invite next N preview. */
export async function nextWaiting(db: Database, role: WaitlistRole, n: number) {
  return db
    .select({ id: waitlist.id, name: waitlist.name, email: waitlist.email })
    .from(waitlist)
    .where(and(eq(waitlist.status, "waiting"), eq(waitlist.role, role)))
    .orderBy(asc(waitlist.createdAt), asc(waitlist.id))
    .limit(Math.min(Math.max(n, 0), INVITE_BATCH_MAX));
}

/** Uses invite-email quota: the global daily cap first, then the admin's hourly limit. */
async function takeQuota(deps: Deps, actor: string, cost: number): Promise<string | null> {
  const day = await hitIn(deps.db, "invite-day", deps.dailyCap, 24 * 60 * 60, cost);
  if (!day.allowed) {
    return `Today's invite limit (${deps.dailyCap}) is reached, so sign-in codes keep working. Try again tomorrow.`;
  }
  const hour = await hitIn(deps.db, `invite-admin:${actor}`, INVITE_HOURLY_LIMIT, 60 * 60, cost);
  if (!hour.allowed) {
    const at = new Date(nowOf(deps).getTime() + hour.retryAfterSeconds * 1000);
    return `Too many invite emails this hour. Try again after ${at.toISOString().slice(11, 16)} UTC.`;
  }
  return null;
}

/** Sends each email after the invite is saved, 5 at a time, recording sent or failed per row. */
async function sendInvites(deps: Deps, rows: { id: string; email: string; role: string }[], batchId: string) {
  let failed = 0;
  for (let i = 0; i < rows.length; i += 5) {
    await Promise.all(
      rows.slice(i, i + 5).map(async (r) => {
        const { subject, text } = inviteEmail(r.role, deps.siteUrl);
        try {
          await deps.send({ to: r.email, subject, text, idempotencyKey: `invite-${batchId}-${r.id}` });
          await deps.db
            .update(waitlist)
            .set({ inviteEmailSentAt: nowOf(deps), inviteEmailFailedAt: null })
            .where(eq(waitlist.id, r.id));
        } catch (err) {
          failed++;
          console.error("[admin] invite email failed", r.id, err);
          await deps.db.update(waitlist).set({ inviteEmailFailedAt: nowOf(deps) }).where(eq(waitlist.id, r.id));
        }
      }),
    );
  }
  return failed;
}

/**
 * Invites people: in one transaction each is added to the private-beta list, marked
 * invited and audited; then the emails go out. Only waiting rows change (or removed ones picked by hand), and the
 * allowlist insert ignores duplicates, so two admins can't double-invite. Someone already
 * on the allowlist is skipped (no email) but shown as invited.
 * `pick`: exact ids (Invite) or the oldest N waiting for a role (Invite next N).
 */
export async function invite(
  deps: Deps,
  actor: string,
  pick: { ids: string[] } | { role: WaitlistRole; n: number },
  opts: { brandsOpen: boolean; view?: View },
): Promise<InviteResult> {
  const size = "ids" in pick ? pick.ids.length : pick.n;
  if (size < 1 || size > INVITE_BATCH_MAX) return { ok: false, message: `Pick between 1 and ${INVITE_BATCH_MAX}.` };
  if ("role" in pick && pick.role === "brand" && !opts.brandsOpen) return { ok: false, message: "Brands not open." };

  const quota = await takeQuota(deps, actor, size);
  if (quota) return { ok: false, message: quota };

  const batchId = randomUUID();
  const at = nowOf(deps);
  const { toEmail, skippedIds, changedIds } = await deps.db.transaction(async (tx) => {
    const base = tx.select().from(waitlist);
    const candidates =
      "ids" in pick
        ? await base.where(and(inArray(waitlist.id, pick.ids), inArray(waitlist.status, INVITABLE))).for("update")
        : await base
            .where(and(eq(waitlist.status, "waiting"), eq(waitlist.role, pick.role)))
            .orderBy(asc(waitlist.createdAt), asc(waitlist.id))
            .limit(pick.n)
            .for("update", { skipLocked: true });
    const allowed = candidates.filter((c) => opts.brandsOpen || c.role !== "brand");
    const toEmail: typeof allowed = [];
    const skippedIds: string[] = [];
    for (const c of allowed) {
      const inserted = await tx
        .insert(betaAllowlist)
        .values({ email: normalizeEmail(c.email), note: `Invited by ${actor}` })
        .onConflictDoNothing()
        .returning({ email: betaAllowlist.email });
      if (inserted.length) toEmail.push(c);
      else skippedIds.push(c.id);
    }
    const changedIds = allowed.map((c) => c.id);
    if (toEmail.length) {
      await tx
        .update(waitlist)
        .set({ status: "invited", invitedAt: at, invitedBy: actor, inviteEmailSentAt: null, inviteEmailFailedAt: null })
        .where(and(inArray(waitlist.id, toEmail.map((c) => c.id)), inArray(waitlist.status, INVITABLE)));
    }
    if (skippedIds.length) {
      // Already let in by hand: show them as invited, with no email to resend.
      await tx
        .update(waitlist)
        .set({ status: "invited", invitedBy: actor })
        .where(and(inArray(waitlist.id, skippedIds), inArray(waitlist.status, INVITABLE)));
    }
    if (allowed.length) {
      await tx.insert(adminAudit).values(
        allowed.map((c) => ({
          id: randomUUID(),
          actorEmail: actor,
          action: skippedIds.includes(c.id) ? "invite_skipped" : "invite",
          targetType: "waitlist",
          targetId: c.id,
          batchId,
          before: { status: c.status },
          after: { status: "invited", email: c.email },
        })),
      );
    }
    return { toEmail, skippedIds, changedIds };
  });

  const emailFailed = await sendInvites(deps, toEmail, batchId);
  const requestedMissing = size - changedIds.length; // no longer waiting, or brands closed
  const rows = changedIds.length
    ? (await deps.db.select().from(waitlist).where(inArray(waitlist.id, changedIds))).map((r) => toRow(r, nowOf(deps)))
    : [];
  return {
    ok: true,
    invited: toEmail.length,
    skipped: skippedIds.length + ("ids" in pick ? requestedMissing : 0),
    emailFailed,
    rows,
    counts: await countWaitlist(deps.db, opts.view ?? { role: "all" }),
  };
}

/** Sends an invite email again to someone invited whose email failed or never went out. */
export async function resend(deps: Deps, actor: string, id: string, view: View = { role: "all" }): Promise<InviteResult> {
  const [row] = await deps.db.select().from(waitlist).where(eq(waitlist.id, id)).limit(1);
  if (!row || !needsResend(row, nowOf(deps))) return { ok: false, message: "Nothing to resend." };
  const quota = await takeQuota(deps, actor, 1);
  if (quota) return { ok: false, message: quota };
  const batchId = randomUUID();
  await deps.db.insert(adminAudit).values({
    id: randomUUID(),
    actorEmail: actor,
    action: "resend",
    targetType: "waitlist",
    targetId: id,
    batchId,
    after: { email: row.email },
  });
  const emailFailed = await sendInvites(deps, [row], batchId);
  const [fresh] = await deps.db.select().from(waitlist).where(eq(waitlist.id, id));
  return {
    ok: true,
    invited: 0,
    skipped: 0,
    emailFailed,
    rows: [toRow(fresh, nowOf(deps))],
    counts: await countWaitlist(deps.db, view),
  };
}

/**
 * Takes access away: off the allowlist, marked removed (so Invite next skips them), signed out
 * everywhere, audited with a reason. Never yourself or another admin.
 */
export async function revoke(
  deps: Pick<Deps, "db" | "now">,
  actor: string,
  id: string,
  reason: string,
  adminEmails: string[],
  view: View = { role: "all" },
): Promise<{ ok: true; row: WaitlistRow; counts: Counts } | { ok: false; message: string }> {
  const why = reason.trim();
  if (!why) return { ok: false, message: "Add a short reason." };
  if (why.length > 300) return { ok: false, message: "Keep the reason under 300 characters." };
  const [row] = await deps.db.select().from(waitlist).where(eq(waitlist.id, id)).limit(1);
  if (!row || INVITABLE.includes(row.status)) return { ok: false, message: "They don't have access." };
  const email = normalizeEmail(row.email);
  if (email === normalizeEmail(actor) || adminEmails.includes(email)) {
    return { ok: false, message: "Admins can't be revoked here." };
  }
  await deps.db.transaction(async (tx) => {
    await tx.delete(betaAllowlist).where(eq(sql`lower(${betaAllowlist.email})`, email));
    await tx
      .update(waitlist)
      .set({ status: "removed", invitedAt: null, invitedBy: null, inviteEmailSentAt: null, inviteEmailFailedAt: null })
      .where(eq(waitlist.id, id));
    const owners = await tx.select({ id: user.id }).from(user).where(eq(sql`lower(${user.email})`, email));
    if (owners.length) await tx.delete(session).where(inArray(session.userId, owners.map((o) => o.id)));
    await tx.insert(adminAudit).values({
      id: randomUUID(),
      actorEmail: actor,
      action: "revoke",
      targetType: "waitlist",
      targetId: id,
      reason: why,
      before: { status: row.status },
      after: { status: "removed", email: row.email },
    });
  });
  const [fresh] = await deps.db.select().from(waitlist).where(eq(waitlist.id, id));
  return { ok: true, row: toRow(fresh, nowOf(deps)), counts: await countWaitlist(deps.db, view) };
}

/** First sign-in of an invited email: the row becomes Joined. Called after a session is made. */
export async function markJoined(db: Database, email: string) {
  await db
    .update(waitlist)
    .set({ status: "approved" })
    .where(and(eq(sql`lower(${waitlist.email})`, normalizeEmail(email)), eq(waitlist.status, "invited")));
}

/** Runs after every new session: marks the owner Joined, and never fails sign-in. */
export async function markJoinedAfterSignIn(db: Database, userId: string) {
  try {
    const [owner] = await db.select({ email: user.email }).from(user).where(eq(user.id, userId)).limit(1);
    if (owner) await markJoined(db, owner.email);
  } catch (err) {
    console.error("[auth] marking the waitlist row Joined failed", err);
  }
}

/** Records this visit and returns the previous one (null on the first visit). */
export async function markSeen(db: Database, adminEmail: string, page: string, now = new Date()) {
  const email = normalizeEmail(adminEmail);
  const [prev] = await db
    .select({ seenAt: adminSeen.seenAt })
    .from(adminSeen)
    .where(and(eq(adminSeen.adminEmail, email), eq(adminSeen.page, page)))
    .limit(1);
  await db
    .insert(adminSeen)
    .values({ adminEmail: email, page, seenAt: now })
    .onConflictDoUpdate({ target: [adminSeen.adminEmail, adminSeen.page], set: { seenAt: now } });
  return prev?.seenAt ?? null;
}

/** Every row matching the filters, for the CSV (no paging). */
export async function exportRows(db: Database, opts: { tab: WaitlistTab; role: WaitlistRoleFilter; q?: string }) {
  return db
    .select()
    .from(waitlist)
    .where(and(...filters(opts)))
    .orderBy(desc(waitlist.createdAt), desc(waitlist.id));
}

export async function audit(db: Database, entry: { actor: string; action: string; after?: unknown }) {
  await db.insert(adminAudit).values({
    id: randomUUID(),
    actorEmail: entry.actor,
    action: entry.action,
    targetType: "waitlist",
    after: entry.after ?? null,
  });
}
