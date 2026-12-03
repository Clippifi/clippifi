"use server";

import { headers } from "next/headers";
import { auth } from "@/server/auth";
import { isTikTokHost, parseTikTokLink, type TikTokLink } from "@/lib/tiktok-link";

export type SoundLookup = Exclude<TikTokLink, { kind: "short" }> | { kind: "error" };

/**
 * Checks a TikTok sound link pasted in the campaign wizard. Share links (vm.tiktok.com/…)
 * are followed to where they point, TikTok addresses only, at most three hops. Signed-in
 * people only, so this can't be used as an open redirect follower.
 */
export async function lookUpTikTokSound(raw: string): Promise<SoundLookup> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { kind: "error" };

  let link = parseTikTokLink(raw);
  let url = raw.trim();
  for (let hop = 0; link.kind === "short" && hop < 3; hop++) {
    try {
      const res = await fetch(url, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(5000) });
      const next = res.headers.get("location");
      if (!next) return { kind: "error" };
      url = new URL(next, url).toString();
      if (!isTikTokHost(url)) return { kind: "other" };
      link = parseTikTokLink(url);
    } catch {
      return { kind: "error" };
    }
  }
  return link.kind === "short" ? { kind: "error" } : link;
}
