import { cn } from "@/lib/utils";

// Campaign artwork, 16:9: the thumbnail the brand uploaded, or a gradient from the campaign's
// colours when there isn't one. No text (the title sits below it).
export function CampaignBanner({
  banner,
  className,
  children,
}: {
  banner: { from: string; to: string; image?: string };
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn("relative aspect-video overflow-hidden", className)}
      style={{ backgroundImage: `linear-gradient(135deg, ${banner.from} 0%, ${banner.to} 100%)` }}
    >
      {banner.image && (
        // eslint-disable-next-line @next/next/no-img-element -- a data URL from the brand's device until E2 stores files
        <img src={banner.image} alt="" className="absolute inset-0 size-full object-cover" />
      )}
      {children}
    </div>
  );
}
