import * as React from "react"
import { chipVariants } from "@heroui/styles"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

// Status chips are HeroUI's Chip (.chip classes: 12px medium text, soft tinted fill). Colour follows
// meaning and every chip carries a word, so state never relies on colour alone.
type Variant = "default" | "secondary" | "brand" | "success" | "warning" | "destructive" | "info" | "outline" | "ghost" | "link"

const HERO: Partial<Record<Variant, { color: "default" | "success" | "warning" | "danger" | "accent"; variant: "secondary" | "soft" | "tertiary" }>> = {
  default: { color: "default", variant: "secondary" },
  secondary: { color: "default", variant: "soft" },
  success: { color: "success", variant: "soft" },
  warning: { color: "warning", variant: "soft" },
  destructive: { color: "danger", variant: "soft" },
  outline: { color: "default", variant: "tertiary" },
  ghost: { color: "default", variant: "tertiary" },
  link: { color: "default", variant: "tertiary" },
}

function badgeVariants({ variant = "secondary" }: { variant?: Variant | null } = {}) {
  const v = variant ?? "secondary"
  const hero = HERO[v]
  return cn(
    chipVariants({ color: hero?.color ?? "default", variant: hero?.variant ?? "secondary" }).base(),
    "gap-1 [&>svg]:pointer-events-none [&>svg]:size-3.5!",
    v === "secondary" && "text-muted",
    v === "brand" && "[--chip-bg:var(--brand)] [--chip-fg:var(--brand-foreground)]",
    v === "info" && "[--chip-bg:var(--info-soft)] [--chip-fg:var(--info-soft-foreground)]",
    v === "outline" && "shadow-field bg-surface",
    v === "link" && "transition-opacity hover:opacity-70",
  )
}

function Badge({
  className,
  variant = "secondary",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> & { variant?: Variant | null; asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"
  return <Comp data-slot="badge" data-variant={variant} className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
