// Admin waitlist rules that need no database (admin plan: private-docs/docs/designs/admin.md §5, §6b).

export const WAITLIST_STATUSES = ["waiting", "invited", "approved"] as const;
export type WaitlistStatus = (typeof WAITLIST_STATUSES)[number];
export const WAITLIST_TABS = ["waiting", "invited", "approved", "all"] as const;
export type WaitlistTab = (typeof WAITLIST_TABS)[number];
export const WAITLIST_ROLES = ["all", "creator", "brand"] as const;
export type WaitlistRoleFilter = (typeof WAITLIST_ROLES)[number];
export type WaitlistRole = Exclude<WaitlistRoleFilter, "all">;

/** One label per status; "approved" reads "Joined" (signed in at least once). */
export const STATUS_LABEL: Record<WaitlistStatus, string> = { waiting: "Waiting", invited: "Invited", approved: "Joined" };
export const TAB_LABEL: Record<WaitlistTab, string> = { ...STATUS_LABEL, all: "All" };

export const INVITE_BATCH_MAX = 50;
export const PAGE_SIZE = 50;
/** Invite emails per admin per hour (Resend included). */
export const INVITE_HOURLY_LIMIT = 200;
/** An invite with no sent or failed time after this long never reached the email step. */
export const STUCK_INVITE_MS = 5 * 60 * 1000;

/** The daily invite cap: below the Resend account's limit so sign-in codes always get through. */
export function inviteDailyCap(value: string | undefined): number {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : 30;
}

/** Whether a row offers Resend: its email failed, or it never got sent at all. */
export function needsResend(
  row: { status: string; invitedAt: Date | null; inviteEmailSentAt: Date | null; inviteEmailFailedAt: Date | null },
  now: Date,
): boolean {
  if (row.status !== "invited" || !row.invitedAt) return false;
  if (row.inviteEmailFailedAt) return true;
  return !row.inviteEmailSentAt && now.getTime() - row.invitedAt.getTime() > STUCK_INVITE_MS;
}

/** Search text for ILIKE: % and _ match themselves, not "anything". */
export function likePattern(q: string): string {
  return `%${q.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/** One CSV cell. Cells a spreadsheet would run as a formula (= + - @ tab CR) get a leading '. */
export function csvCell(value: string | null | undefined): string {
  let v = value ?? "";
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function csvRow(cells: (string | null | undefined)[]): string {
  return cells.map(csvCell).join(",");
}

/** Keyset cursor: the last row's created time and id. */
export function encodeCursor(row: { createdAt: Date; id: string }): string {
  return `${row.createdAt.toISOString()}_${row.id}`;
}

export function decodeCursor(cursor: string | null | undefined): { createdAt: Date; id: string } | null {
  if (!cursor) return null;
  const i = cursor.indexOf("_");
  if (i < 0) return null;
  const createdAt = new Date(cursor.slice(0, i));
  const id = cursor.slice(i + 1);
  return Number.isNaN(createdAt.getTime()) || !id ? null : { createdAt, id };
}

/**
 * The invite email. Fixed copy only: the waitlist name is whatever the person typed, so it
 * never goes into an email we send.
 */
export function inviteEmail(role: string, siteUrl: string): { subject: string; text: string } {
  const login = `${siteUrl.replace(/\/$/, "")}/login`;
  const next =
    role === "brand"
      ? "Then create your first campaign."
      : "Then connect your TikTok and pick a campaign to start earning.";
  return {
    subject: "You're in: welcome to Clippifi",
    text: [
      "You're in. Your spot in the Clippifi private beta is ready.",
      "",
      `Sign in with an email code: ${login}`,
      "Use this email address to sign in.",
      "",
      next,
      "",
      "Clippifi",
    ].join("\n"),
  };
}
