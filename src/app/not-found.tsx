import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";

export const metadata: Metadata = { title: "Page not found — Clippifi" };

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col bg-brand">
      <Navbar onBand />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-start justify-center px-4 py-section sm:px-6 lg:px-8">
        <h1 className="text-display font-semibold text-balance text-black">This page isn&apos;t here.</h1>
        <p className="mt-5 text-lede text-black/70">The link may be old, or typed wrong.</p>
        <Link href="/" className="mt-8 rounded-full bg-ink px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-ink/90">
          Back to the home page
        </Link>
      </main>
      <Footer />
    </div>
  );
}
