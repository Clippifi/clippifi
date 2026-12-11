import { cn } from "@/lib/utils"

// One soft shine sweeps across every placeholder on the screen at once (HeroUI's single shimmer,
// coss ui's recipe): the highlight is drawn against the viewport (background-attachment: fixed), so
// separate blocks light up as one wave instead of each pulsing on its own.
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("skeleton-shimmer rounded-md", className)}
      {...props}
    />
  )
}

export { Skeleton }
