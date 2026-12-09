"use server";

import { adminDeps, adminSwitches, requireAdmin } from "@/server/admin";
import {
  countWaiting,
  invite,
  markSeen,
  nextWaiting,
  resend,
  revoke,
  type InviteResult,
} from "@/server/admin-waitlist";
import { db } from "@/server/db";
import { INVITE_BATCH_MAX, WAITLIST_ROLES, type WaitlistRole } from "@/lib/admin-waitlist";
import type { View } from "@/server/admin-waitlist";

// Admin waitlist actions. Server actions are public endpoints, so each one checks the admin
// itself (first line) and re-checks the switches the page also uses to hide buttons.

const isRole = (v: unknown): v is WaitlistRole => v === "creator" || v === "brand";
const closedMessage = "Private beta off. Anyone can sign in.";

/** The page's role filter and search, so returned counts match its tabs. */
function cleanView(view: unknown): View {
  const v = (view ?? {}) as { role?: unknown; q?: unknown };
  const role = WAITLIST_ROLES.find((r) => r === v.role) ?? "all";
  return { role, q: typeof v.q === "string" ? v.q.slice(0, 100) : "" };
}

export async function inviteOneAction(id: string, view?: View): Promise<InviteResult> {
  const { user } = await requireAdmin();
  const s = adminSwitches();
  if (!s.privateBeta) return { ok: false, message: closedMessage };
  if (typeof id !== "string" || !id) return { ok: false, message: "Pick someone." };
  return invite(adminDeps(), user.email, { ids: [id] }, { brandsOpen: s.brandsOpen, view: cleanView(view) });
}

export async function inviteNextAction(role: string, n: number, view?: View): Promise<InviteResult> {
  const { user } = await requireAdmin();
  const s = adminSwitches();
  if (!s.privateBeta) return { ok: false, message: closedMessage };
  if (!isRole(role)) return { ok: false, message: "Pick creators or brands." };
  if (!Number.isInteger(n) || n < 1 || n > INVITE_BATCH_MAX) return { ok: false, message: `Pick 1 to ${INVITE_BATCH_MAX}.` };
  return invite(adminDeps(), user.email, { role, n }, { brandsOpen: s.brandsOpen, view: cleanView(view) });
}

/** The Invite next N preview: how many are waiting and the first names. */
export async function previewNextAction(role: string, n: number) {
  await requireAdmin();
  if (!isRole(role) || !WAITLIST_ROLES.includes(role)) return { waiting: 0, people: [] };
  const [waiting, people] = await Promise.all([countWaiting(db, role), nextWaiting(db, role, Math.min(n, 5))]);
  return { waiting, people: people.map((p) => ({ id: p.id, label: p.name?.trim() || p.email })) };
}

export async function resendAction(id: string, view?: View): Promise<InviteResult> {
  const { user } = await requireAdmin();
  if (typeof id !== "string" || !id) return { ok: false, message: "Pick someone." };
  return resend(adminDeps(), user.email, id, cleanView(view));
}

export async function revokeAction(id: string, reason: string, view?: View) {
  const { user } = await requireAdmin();
  const s = adminSwitches();
  if (!s.privateBeta) return { ok: false as const, message: closedMessage };
  if (typeof id !== "string" || typeof reason !== "string") return { ok: false as const, message: "Pick someone." };
  return revoke({ db }, user.email, id, reason, s.adminEmails, cleanView(view));
}

/** Records this visit to the waitlist and returns the previous one (ISO, or null). */
export async function markSeenAction(): Promise<string | null> {
  const { user } = await requireAdmin();
  const prev = await markSeen(db, user.email, "waitlist");
  return prev?.toISOString() ?? null;
}
