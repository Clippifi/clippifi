import { Squircle } from "@/components/ui/squircle";
import { cn } from "@/lib/utils";

// A filled icon on a soft rounded square (DESIGN.md → Icon tiles). Use it to lead a
// card, a list row or a stat. Tones: brand (yellow), ink (charcoal), and the meaning
// colours; platform tiles pass their own className (e.g. the TikTok black).
const tones = {
  brand: "bg-brand text-brand-foreground",
  ink: "bg-default text-foreground",
  muted: "bg-default text-foreground",
  success: "bg-success-soft text-success-soft-foreground",
  warning: "bg-warning-soft text-warning-soft-foreground",
  info: "bg-info-soft text-info-soft-foreground",
  danger: "bg-danger-soft text-danger",
} as const;

// HeroUI proportions: 32 / 40 / 48px tiles with 16 / 20 / 24px icons, radius 8 / 12 / 16 (HeroUI lg / xl / 2xl).
const sizes = {
  sm: { className: "size-8 rounded-lg [&_svg]:size-4", px: 32, radius: 8 },
  md: { className: "size-10 rounded-xl [&_svg]:size-5", px: 40, radius: 12 },
  lg: { className: "size-12 rounded-2xl [&_svg]:size-6", px: 48, radius: 16 },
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
