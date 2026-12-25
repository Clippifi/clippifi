"use server";

import { headers } from "next/headers";
import { db } from "@/server/db";
import { hit } from "@/server/rate-limit";
import { addToWaitlist } from "@/server/waitlist";
import { parseWaitlistForm } from "@/lib/waitlist-input";

export type WaitlistState = { status: "idle" | "joined" | "error"; message?: string };

async function clientIp() {
  const h = await headers();
  return (h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
}

// Adds someone to the waitlist. Always answers the same way whether or not they were
// already on it, so the form can't be used to find out who has signed up.
export async function joinWaitlist(_prev: WaitlistState, form: FormData): Promise<WaitlistState> {
  const input = parseWaitlistForm(form);
  if (!input.ok) return { status: "error", message: input.message };
  if (input.bot) return { status: "joined" }; // a bot: pretend it worked

  return join({ email: input.email, name: input.name, role: input.role });
}

/** Someone without an invite tried to sign in: their email goes on the list, so nobody asks for it twice. */
export async function joinFromSignIn(email: string): Promise<WaitlistState> {
  const form = new FormData();
  form.set("email", String(email));
  const input = parseWaitlistForm(form);
  if (!input.ok) return { status: "error", message: input.message };
  return join({ email: input.email });
}

async function join(person: Parameters<typeof addToWaitlist>[1]): Promise<WaitlistState> {
  // Coming from sign-in takes two calls (the email, then the name), so 20 is about 10 people an hour.
  const { allowed } = await hit(`waitlist-ip:${await clientIp()}`, 20, 60 * 60);
  if (!allowed) return { status: "error", message: "Too many tries. Please try again in an hour." };
  await addToWaitlist(db, person);
  return { status: "joined" };
}
