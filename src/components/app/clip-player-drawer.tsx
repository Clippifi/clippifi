"use client";

import { ClipVideo, ReviewChip, type CardClip } from "@/components/app/review-card";
import { CheckCircle, ErrorCircle } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";

// Phones: the clip plays full screen, with Reject and Approve at the bottom in thumb reach
// (plan D9). Vaul traps focus, closes on Esc or a swipe down, and gives focus back to the
// thumbnail that opened it (D10).
export function ClipPlayerDrawer({
  clip,
  now,
  onClose,
  onPlay,
  onApprove,
  onReject,
}: {
  clip: CardClip | null;
  now: Date;
  onClose: () => void;
  onPlay: () => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  const decidable = clip?.status === "pending";
  return (
    <Drawer open={clip !== null} onOpenChange={(next) => !next && onClose()}>
      <DrawerContent className="h-[94dvh] data-[vaul-drawer-direction=bottom]:max-h-[94dvh]">
        {clip && (
          <>
            <DrawerHeader className="flex-row items-start justify-between gap-3 text-left">
              <div className="min-w-0">
                <DrawerTitle className="truncate text-subhead font-semibold tracking-[-0.01em]">@{clip.handle}</DrawerTitle>
                <DrawerDescription className="truncate text-caption">{clip.campaignTitle}</DrawerDescription>
              </div>
              <ReviewChip clip={clip} now={now} className="shrink-0" />
            </DrawerHeader>
            <div className="flex min-h-0 flex-1 items-center justify-center px-4">
              <ClipVideo clip={clip} variant="player" onPlay={onPlay} className="h-full max-h-full w-auto max-w-full" />
            </div>
            {decidable && (
              <div className="grid grid-cols-2 gap-2 p-4">
                <Button variant="destructive" size="lg" onClick={onReject} aria-label={`Reject @${clip.handle}'s clip`}>
                  <ErrorCircle />
                  Reject
                </Button>
                <Button size="lg" onClick={onApprove} disabled={clip.missing || clip.flagged} aria-label={`Approve @${clip.handle}'s clip`}>
                  <CheckCircle />
                  Approve
                </Button>
              </div>
            )}
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
