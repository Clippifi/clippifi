import { AppShell } from "@/components/app/app-shell";

export default function BrandLayout({ children }: LayoutProps<"/b">) {
  return <AppShell mode="brand">{children}</AppShell>;
}
