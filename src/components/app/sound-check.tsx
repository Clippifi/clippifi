"use client";

import { useEffect, useState } from "react";
import { TikTokIcon } from "@/components/app/platform-icons";
import { Music, Spinner } from "@/components/icons";
import { isTikTokHost, parseTikTokLink } from "@/lib/tiktok-link";
import { lookUpTikTokSound, type SoundLookup } from "@/server/tiktok-sound";

// Under the TikTok sound field: "Looking up sound…", then what the link is (reference 44).
// TikTok gives no cover art to servers, so it shows the sound's name, or the video it comes from.
export function SoundCheck({ url }: { url: string }) {
  const [result, setResult] = useState<{ url: string; found: SoundLookup | null }>({ url: "", found: null });
  const trimmed = url.trim();
  const wanted = isTikTokHost(trimmed) ? trimmed : "";
  // Sound and video links are read right here; only short share links (vm.tiktok.com/…) need
  // the server to follow where they point.
  const local = wanted ? parseTikTokLink(wanted) : null;
  const needsServer = local?.kind === "short";

  useEffect(() => {
    if (!wanted || !needsServer) return;
    let live = true;
    const t = setTimeout(async () => {
      const found = await lookUpTikTokSound(wanted).catch((): SoundLookup => ({ kind: "error" }));
      if (live) setResult({ url: wanted, found });
    }, 450);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [wanted, needsServer]);

  if (!wanted || !local) return null;
  const found: SoundLookup | null = needsServer ? (result.url === wanted ? result.found : null) : (local as SoundLookup);

  return (
    <div aria-live="polite" className="flex min-h-12 items-center gap-3 rounded-inner bg-muted px-3 py-2.5 text-small">
      {!found ? (
        <>
          <Spinner className="size-4 animate-spin text-muted-foreground" />
          <span className="text-muted-foreground">Looking up sound…</span>
        </>
      ) : found.kind === "sound" ? (
        <>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-thumb bg-foreground text-brand-400 dark:bg-brand dark:text-brand-foreground">
            <Music className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{found.name}</span>
            <span className="flex items-center gap-1 text-caption text-muted-foreground">
              <TikTokIcon className="size-3" />
              TikTok sound
            </span>
          </span>
          <a href={found.url} target="_blank" rel="noreferrer" className="tap-target shrink-0 font-medium text-muted-foreground hover:text-foreground">
            Open
          </a>
        </>
      ) : found.kind === "video" ? (
        <>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-thumb bg-foreground text-background">
            <TikTokIcon className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">The sound in {found.author}&apos;s video</span>
            <span className="block text-caption text-muted-foreground">A sound link works best: tap Share on the sound&apos;s page.</span>
          </span>
          <a href={found.url} target="_blank" rel="noreferrer" className="tap-target shrink-0 font-medium text-muted-foreground hover:text-foreground">
            Open
          </a>
        </>
      ) : (
        <span className="text-destructive">We couldn&apos;t read that link. Paste a TikTok sound or video link.</span>
      )}
    </div>
  );
}
