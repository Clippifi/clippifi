import { AlertCircle, CheckCircle, Info, Timer, Warning, ErrorCircle } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { CLIP_STATUS, type ClipStatus } from "@/lib/clip-status";

// A clip's status as a chip: icon plus word, coloured by meaning (never colour alone).
const toneToVariant = { info: "info", success: "success", warning: "warning", danger: "destructive", neutral: "secondary" } as const;

const statusIcon: Record<ClipStatus, React.ComponentType<{ className?: string }>> = {
  in_review: Timer,
  earning: CheckCircle,
  clip_not_found: AlertCircle,
  reconnect_tiktok: Warning,
  under_review: Info,
  rejected: ErrorCircle,
  removed_early: ErrorCircle,
  finished: CheckCircle,
};

// On a clip's cover space is tight: the shorter word, kept on one line.
const coverLabel: Partial<Record<ClipStatus, string>> = { reconnect_tiktok: "Reconnect", clip_not_found: "Not found", under_review: "Checking" };

/** `onCover`: on a clip's cover, a solid surface so the coloured word stays readable. */
export function ClipStatusChip({ status, onCover = false }: { status: ClipStatus; onCover?: boolean }) {
  const { label, tone } = CLIP_STATUS[status];
  const Icon = statusIcon[status];
  return (
    <Badge variant={toneToVariant[tone]} className={onCover ? "max-w-full bg-surface whitespace-nowrap shadow-sm" : undefined}>
      <Icon />
      {onCover ? <span className="truncate">{coverLabel[status] ?? label}</span> : label}
    </Badge>
  );
}
