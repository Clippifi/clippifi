import { AppSidebar } from "@/components/app/app-sidebar";
import { MobileTabBar } from "@/components/app/mobile-tab-bar";
import type { AppMode } from "@/components/app/nav";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { samplePendingReviews } from "@/lib/sample-brand";
import { BRAND_MODE } from "@/server/access";
import { StorageOwner } from "@/components/storage-owner";
import { requireSession } from "@/server/session";

// The signed-in app frame, shared by creator mode (/c) and brand mode (/b): sidebar on wide
// screens, floating tab bar on phones, one content column.
export async function AppShell({ mode, children }: { mode: AppMode; children: React.ReactNode }) {
  const { user } = await requireSession();
  // SAMPLE: the engine counts submissions waiting for this brand's review.
  const reviewCount = mode === "brand" ? samplePendingReviews.length : 0;

  return (
    <SidebarProvider>
      <StorageOwner userId={user.id} />
      <AppSidebar mode={mode} reviewCount={reviewCount} canSwitch={BRAND_MODE} user={{ name: user.name, email: user.email, image: user.image }} />
      <SidebarInset className="min-w-0">
        {/* Bottom padding on phones leaves room for the floating tab bar. Every page shares one
            column, at most 1400px wide and centred, so big screens don't stretch it (DESIGN.md →
            Page width); forms cap their own column inside it. A page that should use the full
            width (Discover's rails) marks an element with data-page-width="full". */}
        <div className="flex w-full min-w-0 flex-1 flex-col px-4 pt-4 pb-28 md:px-8 md:pt-8 md:pb-10">
          <div className="mx-auto flex w-full max-w-[1400px] min-w-0 flex-1 flex-col gap-6 has-[[data-page-width=full]]:max-w-none">
            {children}
          </div>
        </div>
        <MobileTabBar mode={mode} reviewCount={reviewCount} />
      </SidebarInset>
    </SidebarProvider>
  );
}
