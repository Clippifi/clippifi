import { AppShell } from "@/components/app/app-shell";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AppShell mode="admin">{children}</AppShell>;
}
