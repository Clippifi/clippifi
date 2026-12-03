import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";
import { FundDialog } from "@/components/app/fund-dialog";

export default function BrandAppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell mode="brand">
      {children}
      {/* Fund and Add budget open as a popup over any brand page (?fund=). */}
      <Suspense>
        <FundDialog />
      </Suspense>
    </AppShell>
  );
}
