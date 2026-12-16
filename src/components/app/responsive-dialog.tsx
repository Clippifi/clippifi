"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Close } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";

// One component for "show this in a panel": a bottom drawer (Vaul) on phones and a
// centred dialog elsewhere, with the same title, description and body (DESIGN.md → Dialogs).
export function ResponsiveDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  closeButton = false,
  wide = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** A close (×) button in the header, for read-only popups with no Cancel in the footer. */
  closeButton?: boolean;
  /** A little wider (32rem) for read-only detail popups with three-column rows. */
  wide?: boolean;
}) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader className="relative text-left">
            <DrawerTitle className="text-base font-medium">{title}</DrawerTitle>
            {closeButton && (
              <DrawerClose asChild>
                <Button variant="ghost" size="icon-sm" className="absolute top-2 right-2" aria-label="Close">
                  <Close />
                </Button>
              </DrawerClose>
            )}
            {description && <DrawerDescription className="text-body leading-[1.375rem]">{description}</DrawerDescription>}
          </DrawerHeader>
          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pb-1">{children}</div>
          {footer && <div className="flex flex-row flex-wrap items-center justify-end gap-2 p-4">{footer}</div>}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={closeButton} className={wide ? "sm:max-w-lg" : "sm:max-w-md"}>
        <DialogHeader>
          <DialogTitle className="text-base font-medium">{title}</DialogTitle>
          {description && <DialogDescription className="text-body leading-[1.375rem]">{description}</DialogDescription>}
        </DialogHeader>
        {children && <div className="flex min-w-0 flex-col gap-4">{children}</div>}
        {footer && <div className="flex flex-row flex-wrap items-center justify-end gap-2">{footer}</div>}
      </DialogContent>
    </Dialog>
  );
}
