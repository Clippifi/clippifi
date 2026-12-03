import { Squircle } from "@/components/ui/squircle";
import { cn } from "@/lib/utils";

// A filled icon on a soft rounded square (DESIGN.md → Icon tiles). Use it to lead a
// card, a list row or a stat. Tones: brand (yellow), ink (charcoal), and the meaning
// colours; platform tiles pass their own className (e.g. the TikTok black).
const tones = {
  brand: "bg-brand text-brand-foreground",
  ink: "bg-primary text-primary-foreground",
  muted: "bg-muted text-foreground",
  success: "bg-success-muted text-success",
  warning: "bg-warning-muted text-warning",
  info: "bg-info-muted text-info",
  danger: "bg-destructive-muted text-destructive",
} as const;

// px and radius match the tokens (thumb 8, inner 10); the squircle draws them as G2 corners.
const sizes = {
  sm: { className: "size-9 rounded-thumb [&_svg]:size-[1.125rem]", px: 36, radius: 8 },
  md: { className: "size-11 rounded-inner [&_svg]:size-[1.375rem]", px: 44, radius: 10 },
  lg: { className: "size-14 rounded-inner [&_svg]:size-7", px: 56, radius: 10 },
} as const;

export function IconTile({
  tone = "muted",
  size = "md",
  className,
  children,
}: {
  tone?: keyof typeof tones;
  size?: keyof typeof sizes;
  className?: string;
  children: React.ReactNode;
}) {
  const s = sizes[size];
  // A brand surface, so its G2 curve is pixel-exact in every browser (DESIGN.md → Shape).
  return (
    <Squircle asChild radius={s.radius} defaultSize={s.px}>
      <span className={cn("inline-flex shrink-0 items-center justify-center", s.className, tones[tone], className)}>{children}</span>
    </Squircle>
  );
}
