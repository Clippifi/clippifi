import * as React from "react"
import { buttonVariants as heroButton } from "@heroui/styles"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

// Buttons are HeroUI's (.button classes from @heroui/styles: 36px pills, 14px medium text, a small
// press-in), kept on our Radix Slot so `asChild` links work everywhere.
// - default: charcoal (HeroUI primary = our accent), the main action on a screen.
// - secondary: soft grey, the alternative next to it. outline / ghost: quieter still.
// - brand: yellow, ONLY for money actions (Join, Submit clip, Connect TikTok, Withdraw, Fund).
// - destructive: HeroUI danger-soft.
type Variant = "default" | "secondary" | "outline" | "ghost" | "destructive" | "link" | "brand"
type Size = "default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg"

const HERO_VARIANT = {
  default: "primary",
  secondary: "secondary",
  outline: "outline",
  ghost: "ghost",
  destructive: "danger-soft",
  link: "ghost",
  brand: "primary",
} as const

const HERO_SIZE = { default: "md", xs: "sm", sm: "sm", lg: "lg", icon: "md", "icon-xs": "sm", "icon-sm": "sm", "icon-lg": "lg" } as const

const BRAND = "[--button-bg:var(--brand)] [--button-bg-hover:var(--brand-hover)] [--button-bg-pressed:var(--brand-hover)] [--button-fg:var(--brand-foreground)]"

function buttonVariants({ variant = "default", size = "default", className }: { variant?: Variant | null; size?: Size | null; className?: string } = {}) {
  const v = variant ?? "default"
  const s = size ?? "default"
  return cn(
    heroButton({ variant: HERO_VARIANT[v], size: HERO_SIZE[s], isIconOnly: s.startsWith("icon") }),
    v === "brand" && BRAND,
    v === "link" && "h-auto px-0 [--button-bg-hover:transparent] transition-opacity hover:opacity-70",
    s === "xs" && "h-7 gap-1 px-2.5 text-xs md:h-7",
    s === "icon-xs" && "size-7 md:size-7",
    "disabled:pointer-events-none",
    className,
  )
}

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & { variant?: Variant | null; size?: Size | null; asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button"
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  )
}

export { Button, buttonVariants }
