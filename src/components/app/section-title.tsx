import Link from "next/link";
import { LoadingText } from "@/components/app/loadable";
import { ChevronRight } from "@/components/icons";

// A section's title with a link to its full page ("Your campaigns · See all"). Loading-aware.
export function SectionTitle({ title, href, linkLabel }: { title: string; href: string; linkLabel: string }) {
  return (
    <div className="flex items-center justify-between">
      <LoadingText as="h2" className="text-section font-semibold">
        {title}
      </LoadingText>
      <Link href={href} className="tap-target flex items-center gap-0.5 text-small font-medium text-muted transition-colors hover:text-foreground">
        <LoadingText className="flex items-center gap-0.5">
          {linkLabel}
          <ChevronRight className="size-4" />
        </LoadingText>
      </Link>
    </div>
  );
}
