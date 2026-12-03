"use client";

import { usePathname, useSearchParams } from "next/navigation";

// Links that open something on top of the page you're on (the Fund popup: "?fund=…") keep the
// page's own settings in the address (tab, range, filter), so closing the popup or pressing Back
// leaves you exactly where you were (CLAUDE.md, State rule). Other hrefs pass through unchanged.
export function useQueryHref() {
  const pathname = usePathname();
  const params = useSearchParams();
  return (href: string) => {
    if (!href.startsWith("?")) return href;
    const merged = new URLSearchParams(params.toString());
    new URLSearchParams(href.slice(1)).forEach((value, key) => merged.set(key, value));
    return `${pathname}?${merged.toString()}`;
  };
}

/** The address that opens the Fund popup for a campaign ("new" + draft id for a wizard draft). */
export function fundQuery(campaignId: string, draftId?: string) {
  return draftId ? `?fund=new&draft=${encodeURIComponent(draftId)}` : `?fund=${encodeURIComponent(campaignId)}`;
}
