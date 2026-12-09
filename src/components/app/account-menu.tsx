"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MODE_ROOT, type AppMode } from "@/components/app/nav";
import { UserAvatar } from "@/components/app/user-avatar";
import { ChevronDown, LogOut, Settings, ShieldCheck, SwitchMode } from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";

export type AccountUser = { name: string; email: string; image?: string | null };

// The account, top right of every app page (user, 2026-12-04: at the bottom of the sidebar it
// was too hidden). Avatar and name; phones show the avatar only. Opens Settings, the other mode
// and Sign out.
export function AccountMenu({
  mode,
  user,
  canSwitch,
  isAdmin = false,
}: {
  mode: AppMode;
  user: AccountUser;
  canSwitch: boolean;
  isAdmin?: boolean;
}) {
  const router = useRouter();
  const other: AppMode = mode === "brand" ? "creator" : "brand"; // admin has no "other": Back to app is in its sidebar
  // Email-code sign-ins have no name yet (only Google gives one), so the email stands in.
  const name = user.name.trim();

  // Desktop: opens on hover, like a site's account menu; a short delay lets the pointer cross
  // the gap to the menu. Touch and keyboard open it the usual way (tap, Enter, Space).
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const hoverOpen = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hoverClose = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    closeTimer.current = setTimeout(() => setOpen(false), 150);
  };

  async function signOut() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenuTrigger
        ref={trigger}
        aria-label="Your account"
        onPointerEnter={hoverOpen}
        onPointerLeave={hoverClose}
        // With a mouse it's already open from hovering: a click shouldn't close it again.
        onPointerDown={(e) => e.pointerType === "mouse" && e.preventDefault()}
        className="tap-target flex items-center gap-2 rounded-full border border-sidebar-border bg-muted py-1 pr-1 pl-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:pr-3"
      >
        <UserAvatar user={user} className="size-8" />
        <span className="hidden max-w-48 truncate text-small font-medium sm:block">{name || user.email}</span>
        <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={4}
        onPointerEnter={hoverOpen}
        onPointerLeave={hoverClose}
        // A click on the button itself isn't "outside": it keeps the hover-opened menu open.
        onPointerDownOutside={(e) => trigger.current?.contains(e.target as Node) && e.preventDefault()}
        className="min-w-56"
      >
        <DropdownMenuLabel className="flex flex-col font-normal">
          {name && <span className="truncate font-medium text-foreground">{name}</span>}
          <span className={name ? "truncate text-muted-foreground" : "truncate font-medium text-foreground"}>{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={`${MODE_ROOT[mode === "admin" ? "creator" : mode]}/settings`}>
            <Settings />
            Settings
          </Link>
        </DropdownMenuItem>
        {/* One account, two modes. */}
        {canSwitch && mode !== "admin" && (
          <DropdownMenuItem asChild>
            <Link href={MODE_ROOT[other]}>
              <SwitchMode />
              {other === "brand" ? "Switch to brand" : "Switch to creator"}
            </Link>
          </DropdownMenuItem>
        )}
        {/* Founders only (ADMIN_EMAILS); everyone else never sees it. */}
        {isAdmin && mode !== "admin" && (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <ShieldCheck />
              Admin
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={signOut}>
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
