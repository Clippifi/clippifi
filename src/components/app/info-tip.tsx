"use client";

import { useState } from "react";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { Info } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";

const triggerClass =
  "tap-target relative inline-flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50";

// The full definition behind a number: an ⓘ beside its label. Desktop: a small popover on hover
// (or click). Phones have no hover, so there it opens our bottom drawer instead, the way iOS
// shows popovers as sheets on iPhone. `decorative` renders just the icon, for cards that open
// their own drawer when tapped.
export function InfoTip({ label, decorative, children }: { label: string; decorative?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();

  if (decorative) return <Info aria-hidden className="size-4 shrink-0 text-muted-foreground" />;

  if (isMobile) {
    return (
      <>
        <button type="button" aria-label={`What ${label} means`} onClick={() => setOpen(true)} className={triggerClass}>
          <Info className="size-4" />
        </button>
        <ResponsiveDialog
          open={open}
          onOpenChange={setOpen}
          title={label}
          footer={
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Got it
            </Button>
          }
        >
          <p className="text-body text-muted-foreground">{children}</p>
        </ResponsiveDialog>
      </>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`What ${label} means`}
        onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        className={triggerClass}
      >
        <Info className="size-4" />
      </PopoverTrigger>
      <PopoverContent side="top" align="start" className="w-72 text-small leading-5">
        <p className="font-semibold">{label}</p>
        <p className="text-muted-foreground">{children}</p>
      </PopoverContent>
    </Popover>
  );
}
