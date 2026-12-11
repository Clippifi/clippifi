"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { getClipDetail, type ClipDetail } from "@/app/b/(app)/analytics/actions";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatCompact, formatUSD } from "@/lib/format";

const AnalyticsChart = dynamic(() => import("@/components/app/analytics-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-40 w-full rounded-inner" />,
});

// One clip's detail: its own daily views and its numbers, loaded when opened (side sheet on desktop,
// bottom drawer on phones). The open clip lives in the address, so Back closes it.
export function ClipDetailPanel({ clipId, onClose }: { clipId: string | null; onClose: () => void }) {
  const isMobile = useIsMobile();
  const [clip, setClip] = useState<{ id: string; detail: ClipDetail | null } | null>(null);
  useEffect(() => {
    if (!clipId) return;
    let live = true;
    getClipDetail(clipId).then((detail) => live && setClip({ id: clipId, detail }));
    return () => {
      live = false;
    };
  }, [clipId]);
  const detail = clip?.id === clipId ? clip.detail : undefined;
  const open = clipId !== null;
  const title = detail?.title ?? "Clip";
  const subtitle = detail ? `${detail.creatorName} · @${detail.handle}` : "Loading";

  const body =
    detail === undefined ? (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-40 w-full rounded-inner" />
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-16 rounded-inner" />
          ))}
        </div>
      </div>
    ) : detail === null ? (
      <p className="text-small text-muted-foreground">This clip isn&apos;t in your campaigns.</p>
    ) : (
      <div className="flex flex-col gap-4">
        {(detail.removed || detail.outcome !== "approved") && (
          <div className="flex gap-1.5">
            {detail.removed && <span className="rounded-full bg-muted px-2 py-0.5 text-caption font-medium">Post removed</span>}
            {detail.outcome === "waiting" && <span className="rounded-full bg-muted px-2 py-0.5 text-caption font-medium">Waiting for review</span>}
            {detail.outcome === "rejected" && <span className="rounded-full bg-muted px-2 py-0.5 text-caption font-medium">Rejected</span>}
          </div>
        )}
        {detail.days.length === 0 ? (
          <p className="rounded-inner bg-muted px-3 py-6 text-center text-small text-muted-foreground">No views read yet.</p>
        ) : (
          <AnalyticsChart data={detail.days.map((d) => ({ day: d.day, value: d.views }))} label="Views" className="h-40 sm:h-44" />
        )}
        <dl className="grid grid-cols-2 gap-2">
          {[
            ["Counted views", formatCompact(detail.countedViews)],
            ["Total on TikTok", formatCompact(detail.totalViews)],
            ["Spend", formatUSD(detail.spentCents)],
            ["Engagement", detail.engagementRate === null ? "—" : `${(detail.engagementRate * 100).toFixed(1)}%`],
            ["Likes", formatCompact(detail.likes)],
            ["Comments · shares", `${formatCompact(detail.comments)} · ${formatCompact(detail.shares)}`],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5 rounded-inner bg-muted p-3">
              <dt className="text-caption text-muted-foreground">{k}</dt>
              <dd className="text-small font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <Button variant="outline" asChild>
          <a href={detail.tiktokUrl} target="_blank" rel="noreferrer">
            Open on TikTok
          </a>
        </Button>
      </div>
    );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle className="truncate">{title}</DrawerTitle>
            <DrawerDescription>{subtitle}</DrawerDescription>
          </DrawerHeader>
          <div className="max-h-[70vh] overflow-y-auto px-4 pb-6">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="pe-8">{title}</SheetTitle>
          <SheetDescription>{subtitle}</SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto px-4 pb-6">{body}</div>
      </SheetContent>
    </Sheet>
  );
}
