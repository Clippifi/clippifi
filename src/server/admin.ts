import "server-only";
import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { ADMIN_EMAILS, BRAND_MODE, isAdminEmail, PRIVATE_BETA } from "@/server/access";
import { sendEmail } from "@/server/email";
import { requireSession } from "@/server/session";
import type { Deps } from "@/server/admin-waitlist";
import { inviteDailyCap } from "@/lib/admin-waitlist";

/**
 * The signed-in admin, or a 404 (the admin area isn't advertised). Every admin page, server
 * action and route calls this first: a check in the layout doesn't protect actions.
 */
export async function requireAdmin() {
  const session = await requireSession();
  if (!isAdminEmail(session.user.email)) notFound();
  return session;
}

/** What the waitlist work needs, wired to the real database and email. */
export function adminDeps(): Deps {
  return {
    db,
    send: sendEmail,
    siteUrl: process.env.BETTER_AUTH_URL ?? "https://clippifi.com",
    dailyCap: inviteDailyCap(process.env.INVITE_DAILY_CAP),
  };
}

/** Server-side switches the actions re-check (hidden buttons are never the protection). */
export const adminSwitches = () => ({ privateBeta: PRIVATE_BETA, brandsOpen: BRAND_MODE, adminEmails: ADMIN_EMAILS });
