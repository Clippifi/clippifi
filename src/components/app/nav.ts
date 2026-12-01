import { Clapperboard, Compass, Home, Megaphone, Receipt, Settings, Stamp, Wallet } from "@/components/icons";

// The app's sections, shared by the desktop sidebar and the phone tab bar. One account has
// two modes (creator ↔ brand); each mode has its own sections and its own route root.

export type AppMode = "creator" | "brand";
/** `count`: show a live number beside the item (Review: clips waiting for the brand). */
export type NavItem = { title: string; href: string; icon: typeof Home; count?: "review" };

export const creatorNav: NavItem[] = [
  { title: "Home", href: "/c", icon: Home },
  { title: "Discover", href: "/c/campaigns", icon: Compass },
  { title: "My clips", href: "/c/clips", icon: Clapperboard },
  { title: "Earnings", href: "/c/earnings", icon: Wallet },
  { title: "Settings", href: "/c/settings", icon: Settings },
];

export const brandNav: NavItem[] = [
  { title: "Home", href: "/b", icon: Home },
  { title: "Campaigns", href: "/b/campaigns", icon: Megaphone },
  // Every clip waiting on the brand, across campaigns: the brand's most urgent job (72 hours, then overdue).
  { title: "Submissions", href: "/b/submissions", icon: Stamp, count: "review" },
  { title: "Billing", href: "/b/billing", icon: Receipt },
  { title: "Settings", href: "/b/settings", icon: Settings },
];

export const NAV: Record<AppMode, NavItem[]> = { creator: creatorNav, brand: brandNav };
export const MODE_ROOT: Record<AppMode, string> = { creator: "/c", brand: "/b" };

export function isActive(href: string, pathname: string) {
  // A mode's home is active only on itself, not on every page under it.
  if (href === "/c" || href === "/b") return pathname === href;
  // Connections lives under Settings.
  if (href === "/c/settings") return pathname.startsWith("/c/settings") || pathname.startsWith("/c/connections");
  return pathname.startsWith(href);
}
