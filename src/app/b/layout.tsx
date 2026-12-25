import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BRAND_MODE } from "@/server/access";

// Behind sign-in: keep it out of search results.
export const metadata: Metadata = { robots: { index: false } };

// Brand mode: hidden on the live site until it's ready. Pages pick their frame by group:
// (app) has the sidebar and tab bar; (focus) is a full-screen task like Fund.
export default function BrandLayout({ children }: LayoutProps<"/b">) {
  if (!BRAND_MODE) redirect("/c");
  return children;
}
