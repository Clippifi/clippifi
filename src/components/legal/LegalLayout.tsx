import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import Link from "next/link";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import { Melt } from "@/components/landing/ending/parts";
import Contents, { type Section } from "./Contents";

// Every legal page, in the order of the tab bar. One place to add a new document.
export const LEGAL_PAGES = [
  { key: "creator", href: "/terms", label: "Creator Terms" },
  { key: "brand", href: "/terms/brands", label: "Brand Terms" },
  { key: "privacy", href: "/privacy", label: "Privacy Policy" },
  { key: "refunds", href: "/refund-policy", label: "Refunds & Payouts" },
] as const;

export type LegalPageKey = (typeof LEGAL_PAGES)[number]["key"];

type WithChildren = ReactElement<{ children?: ReactNode; id?: string }>;

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return isValidElement(node) ? textOf((node as WithChildren).props.children) : "";
}

/** Gives every section heading an address, so the contents list (and anyone sharing a link) can point at it. */
function withSections(children: ReactNode) {
  const sections: Section[] = [];
  const body = Children.map(children, (child) => {
    if (!isValidElement(child) || child.type !== "h2") return child;
    const heading = child as WithChildren;
    const title = textOf(heading.props.children);
    const id = heading.props.id ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^[-0-9]+|-$/g, "");
    sections.push({ id, title });
    return cloneElement(heading, { id });
  });
  return { sections, body };
}

/** Every legal page, in the website's design (WEBSITE.md): the title on yellow, then contents beside the text. */
export default function LegalLayout({ title, updated, current, children }: { title: string; updated: string; current: LegalPageKey; children: ReactNode }) {
  const { sections, body } = withSections(children);
  return (
    <div className="flex flex-1 flex-col">
      <Navbar onBand />
      <main className="flex-1 bg-white">
        <div className="-mt-16 bg-brand pt-16">
          <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 sm:pt-24 lg:px-8">
            <h1 className="max-w-[48rem] text-[clamp(2.5rem,5.5vw,4.5rem)] leading-[1.02] font-semibold tracking-tight text-balance text-black">{title}</h1>
            <p className="mt-5 text-lede text-black/65">Last updated {updated}</p>
            {/* The other legal documents, one tap away (they are read together). */}
            <nav aria-label="Legal documents" className="mt-8 flex flex-wrap gap-2">
              {LEGAL_PAGES.map((page) => (
                <Link
                  key={page.key}
                  href={page.href}
                  aria-current={page.key === current ? "page" : undefined}
                  className="inline-flex h-9 items-center rounded-full border border-black/15 px-4 text-sm font-medium text-black transition-colors hover:border-black/40 aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-white"
                >
                  {page.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
        <div aria-hidden className="pointer-events-none -mb-24 h-[clamp(13rem,23vw,21rem)] melt" />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-x-16 px-4 pb-section sm:px-6 lg:grid-cols-[4fr_8fr] lg:px-8">
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-32 max-h-[calc(100svh-10rem)] overflow-y-auto pb-6">
              <Contents sections={sections} />
            </div>
          </nav>
          <div className="legal-content max-w-[44rem]">{body}</div>
        </div>
        <Melt />
      </main>
      <Footer />
    </div>
  );
}
