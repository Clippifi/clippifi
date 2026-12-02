import { requireSession } from "@/server/session";

// A full-screen task (Fund): no sidebar or tab bar, so nothing competes with paying.
// Each page brings its own top bar with the way back.
export default async function BrandFocusLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  return <div className="flex min-h-svh flex-col bg-background">{children}</div>;
}
