import { NavIcons as I } from "@/components/icons";

// The app's sections, shared by the desktop sidebar and the phone tab bar. One account has
// two modes (creator ↔ brand); each mode has its own sections and its own route root.

export type AppMode = "creator" | "brand" | "admin";
/** `count`: show a live number beside the item (Review: clips waiting for the brand).
 *  `group`: the sidebar's section heading the item sits under (phones show one flat bar). */
export type NavItem = { title: string; href: string; icon: (typeof I)[keyof typeof I]; group: NavGroup; count?: "review" };
export type NavGroup = "Overview" | "Manage" | "Account" | "Admin";

export const creatorNav: NavItem[] = [
  { title: "Home", href: "/c", icon: I.home, group: "Overview" },
  { title: "Discover", href: "/c/campaigns", icon: I.discover, group: "Overview" },
  { title: "Submissions", href: "/c/submissions", icon: I.clips, group: "Manage" },
  { title: "Analytics", href: "/c/analytics", icon: I.analytics, group: "Manage" },
  { title: "Earnings", href: "/c/earnings", icon: I.earnings, group: "Manage" },
  { title: "Settings", href: "/c/settings", icon: I.settings, group: "Account" },
];

export const brandNav: NavItem[] = [
  { title: "Home", href: "/b", icon: I.home, group: "Overview" },
  { title: "Campaigns", href: "/b/campaigns", icon: I.campaigns, group: "Overview" },
  // Results, then the clips and people behind them (user, 2026-12-15: Analytics under Manage).
  { title: "Analytics", href: "/b/analytics", icon: I.analytics, group: "Manage" },
  // Every clip waiting on the brand, across campaigns. No number in the nav (user: not needed).
  { title: "Submissions", href: "/b/submissions", icon: I.submissions, group: "Manage" },
  // Everyone with clips in the brand's campaigns: numbers, their clips, block / unblock.
  { title: "Creators", href: "/b/creators", icon: I.users, group: "Manage" },
  { title: "Billing", href: "/b/billing", icon: I.billing, group: "Account" },
  { title: "Settings", href: "/b/settings", icon: I.settings, group: "Account" },
];

// Admin (founders only, ADMIN_EMAILS). Slice 1 has the waitlist; the rest arrives with the engine.
export const adminNav: NavItem[] = [
  { title: "Waitlist", href: "/admin/waitlist", icon: I.users, group: "Admin" },
  { title: "Back to app", href: "/c", icon: I.switchMode, group: "Account" },
];

/** The sidebar's sections, in order, each with its items. */
export function navGroups(items: NavItem[]) {
  const groups: { label: NavGroup; items: NavItem[] }[] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last?.label === item.group) last.items.push(item);
    else groups.push({ label: item.group, items: [item] });
  }
  return groups;
}

export const NAV: Record<AppMode, NavItem[]> = { creator: creatorNav, brand: brandNav, admin: adminNav };
export const MODE_ROOT: Record<AppMode, string> = { creator: "/c", brand: "/b", admin: "/admin" };

export function isActive(href: string, pathname: string) {
  // A mode's home is active only on itself, not on every page under it.
  if (href === "/c" || href === "/b") return pathname === href;
  // Connections lives under Settings.
  if (href === "/c/settings") return pathname.startsWith("/c/settings") || pathname.startsWith("/c/connections");
  return pathname.startsWith(href);
}
