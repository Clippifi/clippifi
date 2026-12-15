"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const HEADER_ACTION_ID = "app-header-action";
// The slot is already on the page when a page hydrates, but React only reads it again on a
// re-render; one check straight after mounting finds it without waiting for one.
const checkOnce = (onChange: () => void) => {
  queueMicrotask(onChange);
  return () => {};
};

/** Where the top bar keeps the page's main button (AppShell renders it beside the account). */
export function HeaderActionSlot() {
  return <div id={HEADER_ACTION_ID} className="flex min-w-0 items-center gap-2" />;
}

/**
 * The page's main button, shown in the fixed top bar next to the account (user, 2026-12-04, like
 * the reference's "New Campaign"), so it's always in reach while the page scrolls. One per page.
 */
export function HeaderAction({ children }: { children: React.ReactNode }) {
  const target = useSyncExternalStore(
    checkOnce,
    () => document.getElementById(HEADER_ACTION_ID),
    () => null,
  );
  return target ? createPortal(children, target) : null;
}

/**
 * A page's primary (underline) tabs: they stick right under the top bar while the page scrolls,
 * so where you are and where else you can go stay in view. Full width of the content column.
 */
export function StickyTabs({ children }: { children: React.ReactNode }) {
  return <div className="sticky top-16 z-20 -mx-4 bg-background px-4 pt-1 md:top-14 md:-mx-8 md:px-8">{children}</div>;
}

/**
 * A list page's controls (status switch, search, filters, more), pinned under the top bar (or
 * under a page's pinned tabs, `under="tabs"`) so they're in reach anywhere down a long list.
 * Its padding is only there to cover content scrolling under it; -my-2 cancels it in the layout,
 * so the bar sits FILTER_GAP above its data like every other filter bar (page-header.tsx).
 */
export function PinnedToolbar({ under = "bar", className, children }: { under?: "bar" | "tabs"; className?: string; children: React.ReactNode }) {
  return (
    <div
      data-pinned-toolbar
      className={cn(
        "sticky z-10 -mx-4 -my-2 flex flex-col gap-2 bg-background px-4 py-2 md:-mx-8 md:px-8",
        under === "tabs" ? "top-[6.6rem] md:top-[6.25rem]" : "top-16 md:top-14",
        className,
      )}
    >
      {children}
    </div>
  );
}
