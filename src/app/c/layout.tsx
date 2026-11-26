import { AppShell } from "@/components/app/app-shell";

export default function CreatorLayout({ children }: LayoutProps<"/c">) {
  return <AppShell mode="creator">{children}</AppShell>;
}
