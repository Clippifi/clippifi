"use client";

import { useState } from "react";
import Link from "next/link";
import { Close, Menu } from "@/components/icons";
import { authClient } from "@/lib/auth-client";
import { UserAvatar } from "@/components/app/user-avatar";
import Logo from "@/components/Logo";
import { btnPrimary } from "@/lib/button-styles";

type NavLink = { label: string; href: string };

const sectionLinks: NavLink[] = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "For creators", href: "/#creators" },
  { label: "For brands", href: "/#brands" },
  { label: "Questions", href: "/#faq" },
];

const navLink =
  "relative text-sm text-slate-600 hover:text-brand-600 transition-colors after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-brand-500 after:transition-transform after:duration-200 hover:after:scale-x-100 dark:text-slate-300 dark:hover:text-brand-400 dark:after:bg-brand-400";

// One account pill, the same size signed in or out. The waitlist button lives in the hero only.
// onBand (the landing page): there is no bar. Brand yellow pours from the top edge and melts away under
// the links, so it vanishes into the hero and stays as a soft glow over the white sections (user's idea,
// 2026-12-24). The hero slides up underneath it (`-mt-16`). Other pages keep the plain white bar.
export default function Navbar({ onBand = false }: { onBand?: boolean }) {
  const [open, setOpen] = useState(false);
  // On yellow a yellow button would vanish, so actions turn charcoal there.
  const action = onBand ? "bg-ink font-semibold text-white hover:bg-ink/90 transition-colors" : btnPrimary;
  const linkStyle = onBand ? "text-sm font-medium text-black/85 transition-colors hover:text-black" : navLink;
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const dashboardHref = "/c";

  return (
    <>
    {onBand && (
      // Only brightens dark things passing under the links, so they stay readable while the fade itself stays light.
      <div aria-hidden className="pointer-events-none sticky top-0 z-40 h-0 mix-blend-lighten">
        <div className="h-24 bg-brand sm:h-36 mask-[linear-gradient(to_bottom,rgb(0_0_0/0.72)_30%,rgb(0_0_0/0.5)_48%,rgb(0_0_0/0.2)_68%,rgb(0_0_0/0.05)_85%,transparent)]" />
      </div>
    )}
    <header
      className={
        onBand
          ? "sticky top-0 z-50"
          : "sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:border-white/10 dark:bg-[#0a0a0a]/95 dark:supports-[backdrop-filter]:bg-[#0a0a0a]/80"
      }
    >
      {onBand && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 sm:h-36">
          {/* What passes underneath softens first, then the yellow thins out over it in one long, even fade. */}
          <div className="absolute inset-0 backdrop-blur-md mask-[linear-gradient(to_bottom,black_20%,rgb(0_0_0/0.75)_38%,rgb(0_0_0/0.3)_58%,transparent_80%)]" />
          <div
            className={`absolute inset-0 ${
              open
                ? "bg-brand"
                : "melt-soft"
            }`}
          />
        </div>
      )}
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-2 shrink-0">
          <Logo className="h-8 w-8 transition-transform duration-200 group-hover:rotate-6" />
          <span className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">Clippifi</span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {sectionLinks.map((link) => (
            <Link key={link.href} href={link.href} className={linkStyle}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <Link
              href={dashboardHref}
              className={`flex h-9 items-center gap-2 rounded-full pr-4 pl-1 text-sm ${action}`}
            >
              <UserAvatar user={user} className="size-7" />
              Dashboard
            </Link>
          ) : (
            <Link href="/login" className={`flex h-9 items-center rounded-full px-5 text-sm ${action}`}>
              Log in
            </Link>
          )}
        </div>

        <div className="flex items-center gap-1 lg:hidden">
          <button
            aria-label="Toggle menu"
            aria-expanded={open}
            className="text-slate-900 dark:text-white"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="relative block h-6 w-6">
              <Menu
                className={`absolute inset-0 h-6 w-6 transition-all duration-200 ${open ? "rotate-90 opacity-0" : "rotate-0 opacity-100"}`}
              />
              <Close
                className={`absolute inset-0 h-6 w-6 transition-all duration-200 ${open ? "rotate-0 opacity-100" : "-rotate-90 opacity-0"}`}
              />
            </span>
          </button>
        </div>
      </div>

      <div
        className={`absolute inset-x-0 top-full grid overflow-hidden transition-[grid-template-rows] duration-300 ease-out lg:hidden ${
          onBand ? "bg-brand" : "bg-white dark:bg-[#0a0a0a]"
        } ${open ? "grid-rows-[1fr] shadow-lg" : "grid-rows-[0fr]"}`}
        aria-hidden={!open}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="px-4 pb-6 pt-2">
            <nav className="flex flex-col gap-1">
              {sectionLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-md px-2 py-2 ${onBand ? "text-base font-medium text-black/80 hover:text-black" : "text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"}`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className={`mt-4 flex items-center gap-3 ${onBand ? "" : "border-t border-slate-200 pt-4 dark:border-white/10"}`}>
              {user ? (
                <Link
                  href={dashboardHref}
                  className={`flex-1 rounded-full px-4 py-2 text-center text-sm ${action}`}
                >
                  Go to Dashboard
                </Link>
              ) : (
                <Link href="/login" className={`flex-1 rounded-full px-4 py-2 text-center text-sm ${action}`}>
                  Log in
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
    </>
  );
}
