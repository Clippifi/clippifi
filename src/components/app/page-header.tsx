import { InfoTip } from "@/components/app/info-tip";

// Page title block: bold title with tight tracking. No explaining subtitle by default (user,
// 2026-12-04: too much explanation); a rule people must know goes behind an ⓘ beside the title.
export function PageHeader({ title, description, info }: { title: string; description?: string; info?: string }) {
  return (
    <div className="flex flex-col gap-1.5 pt-2">
      <h1 className="flex items-center gap-2 text-page font-bold tracking-[-0.025em]">
        {title}
        {info && <InfoTip label={title}>{info}</InfoTip>}
      </h1>
      {description && <p className="text-body leading-[1.375rem] text-muted-foreground">{description}</p>}
    </div>
  );
}
