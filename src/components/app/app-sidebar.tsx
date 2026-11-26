"use client";

import Link from "next/link";
import { isActive, MODE_ROOT, NAV, type AppMode } from "@/components/app/nav";
import { usePathname, useRouter } from "next/navigation";
import { ChevronsUpDown, LogOut, Settings, SwitchMode } from "@/components/icons";
import { BrandMark } from "@/components/app/campaign-card";
import { sampleBrand } from "@/lib/sample-brand";
import Logo from "@/components/Logo";
import { UserAvatar } from "@/components/app/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";


type SidebarUser = { name: string; email: string; image?: string | null };

export function AppSidebar({ mode, user }: { mode: AppMode; user: SidebarUser }) {
  const root = MODE_ROOT[mode];
  const other: AppMode = mode === "brand" ? "creator" : "brand";
  const pathname = usePathname();
  const { state: sidebarState, isMobile, setOpenMobile } = useSidebar();
  // On phones the sidebar is a drawer (opened from the tab bar's menu button): close it on navigation.
  const closeOnPhone = () => {
    if (isMobile) setOpenMobile(false);
  };
  const router = useRouter();

  async function signOut() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <Sidebar collapsible="icon">
      {/* Logo and the collapse toggle live together, so the toggle never scrolls away.
          Expanded: one row, toggle beside the divider. Collapsed: a column, toggle under the symbol. */}
      <SidebarHeader className="group-data-[collapsible=icon]:px-4">
        <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
          <SidebarMenu className="min-w-0 flex-1">
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild className="group-data-[collapsible=icon]:justify-center">
                <Link href={root} onClick={closeOnPhone}>
                  <Logo className="size-6" />
                  <span className="text-subhead font-bold tracking-[-0.02em] text-foreground group-data-[collapsible=icon]:hidden">
                    Clippifi
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          {/* Fades in at its new spot instead of sliding across while the sidebar resizes. */}
          <SidebarTrigger
            key={sidebarState}
            title="Collapse or expand the sidebar (Ctrl+B)"
            className="size-9 shrink-0 rounded-xl text-muted-foreground hover:bg-sidebar-accent/55 hover:text-foreground group-data-[collapsible=icon]:size-10 [&_svg]:size-5 animate-in fade-in-0 duration-200 [animation-delay:180ms] [animation-fill-mode:backwards]"
          />
        </div>
      </SidebarHeader>
      <SidebarContent>
        {/* Brand mode says whose campaigns these are, so the two modes never look alike. */}
        {mode === "brand" && (
          <div className="mx-3 flex items-center gap-2.5 rounded-inner bg-sidebar-accent/60 px-3 py-2.5 group-data-[collapsible=icon]:hidden">
            <BrandMark hue={sampleBrand.hue} className="size-7" />
            <span className="min-w-0">
              <span className="block truncate text-small font-semibold text-foreground">{sampleBrand.name}</span>
              <span className="block text-fine text-muted-foreground">Brand account</span>
            </span>
          </div>
        )}
        <SidebarGroup className="px-3 group-data-[collapsible=icon]:px-4">
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV[mode].map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    tooltip={item.title}
                    isActive={isActive(item.href, pathname)}
                  >
                    <Link href={item.href} onClick={closeOnPhone}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="group-data-[collapsible=icon]:px-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:justify-center">
                  <UserAvatar user={user} className="size-8" />
                  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-medium text-foreground">{user.name || "Your account"}</span>
                    <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-56">
                <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={`${root}/settings`} onClick={closeOnPhone}>
                    <Settings />
                    Settings
                  </Link>
                </DropdownMenuItem>
                {/* One account, two modes. */}
                <DropdownMenuItem asChild>
                  <Link href={MODE_ROOT[other]} onClick={closeOnPhone}>
                    <SwitchMode />
                    {other === "brand" ? "Switch to brand" : "Switch to creator"}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={signOut}>
                  <LogOut />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
