import { AppShell } from "@/components/app/app-shell";

export default function BrandAppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell mode="brand">{children}</AppShell>;
}
