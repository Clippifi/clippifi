"use client";

import { createContext, useContext } from "react";
import { cn } from "@/lib/utils";

// Loading-aware primitives (DESIGN.md → Loading). Separate named exports, not one object: server
// components can't reach into a client module's object (its fields arrive undefined). A route's loading.tsx renders the real component
// inside <LoadingProvider> with placeholder data of realistic length; every primitive then paints
// itself as our one Skeleton shimmer (ui/skeleton's `skeleton-shimmer`) at exactly its real size,
// so nothing moves when the data arrives. Outside a provider they render the real thing unchanged.

const LoadingContext = createContext(false);

export function LoadingProvider({ loading = true, children }: { loading?: boolean; children: React.ReactNode }) {
  return <LoadingContext.Provider value={loading}>{children}</LoadingContext.Provider>;
}

/** Whether the nearest provider says "loading" (false when there is none). */
export const useLoading = () => useContext(LoadingContext);

/** The shimmer over real content: what LoadingText adds while loading. For markup that must stay as is. */
export const LOADING_GHOST = "skeleton-shimmer w-fit max-w-full rounded-md text-transparent select-none [&_*]:invisible";

type Tag = "span" | "p" | "h1" | "h2" | "h3" | "dd" | "dt" | "div";

/**
 * Text variant: the real words, painted over by the shimmer. Same tag and classes as the loaded
 * text, so the bar is exactly the size of the line(s) it stands in for; links and icons inside stay
 * in place, invisible.
 */
export function LoadingText({ as: As = "span", className, children, ...rest }: { as?: Tag; className?: string; children: React.ReactNode } & Omit<React.HTMLAttributes<HTMLElement>, "className" | "children">) {
  const loading = useLoading();
  if (!loading)
    return (
      <As className={className} {...rest}>
        {children}
      </As>
    );
  return (
    <As aria-hidden className={cn("skeleton-shimmer w-fit max-w-full rounded-md", className, "text-transparent select-none [&_*]:invisible")}>
      {children}
    </As>
  );
}

/** Circular variant: an avatar's exact circle. Pass the avatar's own size classes. */
export function LoadingAvatar({ className, children }: { className?: string; children: React.ReactNode }) {
  const loading = useLoading();
  if (!loading) return <>{children}</>;
  return <span aria-hidden className={cn("skeleton-shimmer block shrink-0 rounded-full", className)} />;
}

/**
 * Rectangular variant: an image, banner, bar or chip keeps its own box (the child renders,
 * invisible, inside), with the shimmer on top in the radius you pass.
 */
export function LoadingImage({ className, children }: { className?: string; children: React.ReactNode }) {
  const loading = useLoading();
  if (!loading) return <>{children}</>;
  return (
    <div aria-hidden className={cn("skeleton-shimmer overflow-hidden rounded-thumb", className)}>
      <div className="invisible">{children}</div>
    </div>
  );
}

/** Pill variant: a button's exact pill; the real button renders invisible inside to keep its size. */
export function LoadingButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const loading = useLoading();
  if (!loading) return <>{children}</>;
  return (
    <span aria-hidden className={cn("skeleton-shimmer inline-flex w-fit rounded-full", className)}>
      <span className="pointer-events-none invisible inline-flex w-full">{children}</span>
    </span>
  );
}

