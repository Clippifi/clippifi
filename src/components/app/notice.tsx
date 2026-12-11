import { AlertCircle, CheckCircle, Info, Warning } from "@/components/icons";
import { cn } from "@/lib/utils";

// A short inline hint beside the thing it's about: small icon in the tone's colour, one line of
// text, no tinted box (user, 2026-12-04: boxes read as cheap notification banners; real
// notifications come later as their own feature). Title in bold, the rest muted, same line.
const tones = {
  info: { icon: Info, color: "text-info-soft-foreground" },
  success: { icon: CheckCircle, color: "text-success-soft-foreground" },
  warning: { icon: Warning, color: "text-warning-soft-foreground" },
  danger: { icon: AlertCircle, color: "text-danger" },
} as const;

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof tones;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const { icon: Icon, color } = tones[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex items-start gap-2 text-small", className)}>
      <Icon className={cn("mt-0.5 size-4 shrink-0", color)} />
      <p className="min-w-0 text-muted">
        {title && <span className={cn("font-medium", tone === "danger" ? color : "text-foreground")}>{title}</span>}
        {title && children && " "}
        {children}
      </p>
    </div>
  );
}
