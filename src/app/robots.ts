import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// The app itself is behind sign-in and marked noindex in its layouts.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
