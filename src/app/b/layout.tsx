import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { BRAND_MODE } from "@/server/access";

export default function BrandLayout({ children }: LayoutProps<"/b">) {
  if (!BRAND_MODE) redirect("/c");
  return <AppShell mode="brand">{children}</AppShell>;
}
