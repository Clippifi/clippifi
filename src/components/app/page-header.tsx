import { InfoTip } from "@/components/app/info-tip";
import { LoadingText } from "@/components/app/loadable";
import { cn } from "@/lib/utils";

/**
 * The space between a filter bar (tabs, search, campaign, date range) and the data it controls:
 * 1rem, on every page (DESIGN.md → Filters). Filters sit right above their data, never apart from it.
 */
export const FILTER_GAP = "gap-4";

// Page title block: bold title with tight tracking. No explaining subtitle by default (user,
// 2026-12-04: too much explanation); a rule people must know goes behind an ⓘ beside the title.
// `children` is a line under the title (the sample-data pill, "Updated …"). `aside` is the page's
// filters: on the right, level with the bottom of the title block, once there's room (else below).
export function PageHeader({
  title,
  description,
  info,
  children,
  aside,
  className,
}: {
  title: React.ReactNode;
  description?: string;
  info?: React.ReactNode;
  children?: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
}) {
  const block = (
    <div className="flex min-w-0 flex-col gap-1.5 pt-2">
      <LoadingText as="h1" className="flex items-center gap-2 text-page font-semibold">
        {title}
        {info && <InfoTip label={typeof title === "string" ? title : "About this page"}>{info}</InfoTip>}
      </LoadingText>
      {description && <p className="text-body leading-[1.375rem] text-muted">{description}</p>}
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
  if (!aside) return className ? <div className={className}>{block}</div> : block;
  return (
    <div className={cn("@container/page-header", className)}>
      <div className="flex flex-col gap-3 @4xl/page-header:flex-row @4xl/page-header:items-end @4xl/page-header:justify-between">
        {block}
        <div className="min-w-0 @4xl/page-header:shrink-0">{aside}</div>
      </div>
    </div>
  );
}
