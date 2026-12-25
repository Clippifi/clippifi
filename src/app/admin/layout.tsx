import type { Metadata } from "next";
import { AppShell } from "@/components/app/app-shell";

// Behind sign-in: keep it out of search results.
export const metadata: Metadata = { robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AppShell mode="admin">{children}</AppShell>;
}
