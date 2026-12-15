"use client";

import { useState } from "react";
import { ResponsiveDialog } from "@/components/app/responsive-dialog";
import { Info } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";

const triggerClass =
  "tap-target relative inline-flex size-5 shrink-0 items-center justify-center rounded-full text-muted transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-focus/50";

// The full definition behind a number: an ⓘ beside its label. Desktop: a small popover on hover
// (or click). Phones have no hover, so there it opens our bottom drawer instead, the way iOS
// shows popovers as sheets on iPhone. `decorative` renders just the icon, for cards that open
// their own drawer when tapped.
export function InfoTip({ label, decorative, children }: { label: string; decorative?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();

  if (decorative) return <Info aria-hidden className="size-4 shrink-0 text-muted" />;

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
          <p className="text-body text-muted">{children}</p>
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
        <p className="font-medium">{label}</p>
        <p className="text-muted">{children}</p>
      </PopoverContent>
    </Popover>
  );
}

const labelClass =
  "cursor-help truncate text-left underline decoration-muted/60 decoration-dotted underline-offset-4 outline-none transition-colors hover:text-foreground focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-focus/50";

// The same definition, with the label itself as the trigger: a dotted underline says "hover or tap
// me to learn what this is" without an extra ⓘ on every number (DESIGN.md → Charts and number tiles).
export function InfoLabel({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <>
        <button type="button" onClick={() => setOpen(true)} className={labelClass}>
          {label}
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
          <p className="text-body text-muted">{children}</p>
        </ResponsiveDialog>
      </>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        className={labelClass}
      >
        {label}
      </PopoverTrigger>
      <PopoverContent side="top" align="start" className="w-72 text-small leading-5">
        <p className="font-medium">{label}</p>
        <p className="text-muted">{children}</p>
      </PopoverContent>
    </Popover>
  );
}
