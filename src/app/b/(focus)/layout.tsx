import { Suspense } from "react";
import { FundDialog } from "@/components/app/fund-dialog";
import { StorageOwner } from "@/components/storage-owner";
import { requireSession } from "@/server/session";

// A full-screen task (the campaign wizard): no sidebar or tab bar, so nothing competes with it.
// Each page brings its own top bar with the way back. Fund opens over it as a popup (?fund=new).
export default async function BrandFocusLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <StorageOwner userId={user.id} />
      {children}
      <Suspense>
        <FundDialog />
      </Suspense>
    </div>
  );
}
