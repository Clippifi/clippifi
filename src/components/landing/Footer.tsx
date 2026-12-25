import { SUPPORT_EMAIL } from "@/lib/site";
import Image from "next/image";
import Link from "next/link";
import Logo from "@/components/Logo";
import PrintedPhoto from "@/components/landing/texture/PrintedPhoto";

const columns = [
  {
    title: "Creators",
    links: [
      { label: "How creators earn", href: "/#creators" },
      { label: "Start earning", href: "/login" },
    ],
  },
  {
    title: "Brands",
    links: [
      { label: "How campaigns work", href: "/#brands" },
      { label: "Campaign types", href: "/#campaigns" },
      { label: "Launch a campaign", href: "/login" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Questions", href: "/#faq" },
      { label: "Contact", href: `mailto:${SUPPORT_EMAIL}` },
    ],
  },
] as const;

/** The page ends on brand yellow, straight on from the section above, with the hero's crowd peeking over the bottom edge. */
export default function Footer() {
  return (
    <footer className="overflow-hidden bg-brand pt-16 text-black/70">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2">
              <Logo tone="ink" className="h-8 w-8" />
              <span className="text-lg font-semibold text-black">Clippifi</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm text-black/70">
              Brands pay creators for real, verified views.
            </p>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-semibold text-black">{col.title}</h4>
              <ul className="mt-4 space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith("/") ? (
                      <Link
                        href={link.href}
                        className="text-sm text-black/70 transition-colors duration-200 hover:text-black"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        className="text-sm text-black/70 transition-colors duration-200 hover:text-black"
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Everything legal sits in one place: the Terms of Service (creator, brand, refunds) and the
            Privacy Policy, never scattered through the columns above. */}
        <div className="mt-12 flex flex-col items-center gap-3 border-t border-black/10 py-6 text-xs sm:flex-row sm:justify-between">
          <p className="text-center text-black/70 sm:text-left">© 2026 Clippifi. Not affiliated with TikTok, Instagram or YouTube.</p>
          <nav aria-label="Legal" className="flex gap-5">
            <Link href="/privacy" className="text-black/70 transition-colors duration-200 hover:text-black">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-black/70 transition-colors duration-200 hover:text-black">
              Terms of Service
            </Link>
          </nav>
        </div>
      </div>
      <div aria-hidden className="relative left-1/2 mt-6 aspect-[1990/175] w-[max(100%,62rem)] -translate-x-1/2">
        <Image src="/landing/crowd-heads.webp" alt="" fill sizes="max(100vw, 62rem)" className="object-cover object-bottom opacity-0" />
        <PrintedPhoto wander dot={0.2} reach={9} />
      </div>
    </footer>
  );
}
