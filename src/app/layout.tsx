import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { FocusModality } from "@/components/focus-modality";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "@/lib/site";
import "./globals.css";

// Inter variable: every weight in one file, plus the optical-size axis so large
// headings get display spacing and small text stays open (like SF Display / SF Text).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Pages set only their own name ("Earnings"); shared links reuse the title, description and picture.
  title: { default: SITE_TITLE, template: "%s · Clippifi" },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "Clippifi", locale: "en", url: "./" },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider>
          <TooltipProvider>
            {/* Page state (tabs, filters, search) lives in the web address via nuqs, so Back,
                reload and shared links keep it (CLAUDE.md → State). */}
            <NuqsAdapter>{children}</NuqsAdapter>
          </TooltipProvider>
          <Toaster />
          <FocusModality />
        </ThemeProvider>
      </body>
    </html>
  );
}
