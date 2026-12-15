import { cn } from "@/lib/utils";
import { AccountMenu } from "@/components/app/account-menu";
import { HeaderActionSlot } from "@/components/app/header-action";
import { AppSidebar } from "@/components/app/app-sidebar";
import Logo from "@/components/Logo";
import Link from "next/link";
import { MODE_ROOT } from "@/components/app/nav";
import { MobileTabBar } from "@/components/app/mobile-tab-bar";
import type { AppMode } from "@/components/app/nav";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { samplePendingReviews } from "@/lib/sample-brand";
import { notFound } from "next/navigation";
import { BRAND_MODE, isAdminEmail } from "@/server/access";
import { StorageOwner } from "@/components/storage-owner";
import { requireSession } from "@/server/session";

// The signed-in app frame, shared by creator mode (/c) and brand mode (/b): sidebar on wide
// screens, floating tab bar on phones, one content column.
export async function AppShell({ mode, children }: { mode: AppMode; children: React.ReactNode }) {
  const { user } = await requireSession();
  const isAdmin = isAdminEmail(user.email);
  // The admin area isn't advertised: anyone else gets a 404.
  if (mode === "admin" && !isAdmin) notFound();
  // SAMPLE: the engine counts submissions waiting for this brand's review.
  const reviewCount = mode === "brand" ? samplePendingReviews.length : 0;

  return (
    <SidebarProvider>
      <StorageOwner userId={user.id} />
      <AppSidebar mode={mode} reviewCount={reviewCount} />
      <SidebarInset className="min-w-0">
        {/* Top bar: the account, top right on every page (phones also get the logo on the left). Stays
            put while the page scrolls under it, divided by the same line as the sidebar's edge. */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-sidebar-border bg-background pr-5 pl-4 md:h-14 md:pr-12 md:pl-8">
          <Link href={MODE_ROOT[mode]} aria-label="Clippifi home" className="tap-target md:hidden">
            <Logo className="size-6" />
          </Link>
          <div className="ml-auto flex min-w-0 items-center gap-3">
            <HeaderActionSlot />
            <AccountMenu mode={mode} canSwitch={BRAND_MODE} isAdmin={isAdmin} user={{ name: user.name, email: user.email, image: user.image }} />
          </div>
        </header>
        {/* Bottom padding on phones leaves room for the floating tab bar. Every page shares one
            centred column so big screens don't stretch it (DESIGN.md → Page width): 1400px for brands
            (tables, dashboards), 64rem for creators (one person's clips and money read better
            narrow; user, 2026-12-15). Forms cap their own column inside it. A page that should use
            the full width (Discover's rails) marks an element with data-page-width="full". */}
        <div className="flex w-full min-w-0 flex-1 flex-col px-4 pt-4 pb-28 md:px-8 md:pt-6 md:pb-10">
          <div className={cn("mx-auto flex w-full min-w-0 flex-1 flex-col gap-6 has-[[data-page-width=full]]:max-w-none", mode === "creator" ? "max-w-[64rem]" : "max-w-[1400px]")}>
            {children}
          </div>
        </div>
        <MobileTabBar mode={mode} reviewCount={reviewCount} />
      </SidebarInset>
    </SidebarProvider>
  );
}
