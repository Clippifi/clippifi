import { StorageOwner } from "@/components/storage-owner";
import { requireSession } from "@/server/session";

// A full-screen task (Fund): no sidebar or tab bar, so nothing competes with paying.
// Each page brings its own top bar with the way back.
export default async function BrandFocusLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <StorageOwner userId={user.id} />
      {children}
    </div>
  );
}
