"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CheckCircle, ErrorCircle, Info, Spinner, Warning } from "@/components/icons"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: (
          <CheckCircle className="size-[1.125rem]" />
        ),
        info: (
          <Info className="size-[1.125rem]" />
        ),
        warning: (
          <Warning className="size-[1.125rem]" />
        ),
        error: (
          <ErrorCircle className="size-[1.125rem]" />
        ),
        loading: (
          <Spinner className="size-4 animate-spin" />
        ),
      }}
      // Toasts are boxes (DESIGN.md → Shape and Surfaces): card radius, soft shadow, no
      // border, our font. Top middle on every screen: the bottom holds the phone tab bar and
      // the fixed action bars, and messages at the top are where iPhone shows them. Below the
      // notch on phones.
      position="top-center"
      offset={{ top: 16 }}
      mobileOffset={{ top: "calc(12px + env(safe-area-inset-top))" }}
      style={
        {
          "--normal-bg": "var(--overlay)",
          "--normal-text": "var(--foreground)",
          "--normal-border": "transparent",
          "--border-radius": "var(--radius-card)",
          fontFamily: "inherit",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast gap-3! rounded-3xl! bg-overlay! px-4! py-3! text-sm! text-foreground! shadow-overlay! border-0!",
          title: "font-semibold!",
          description: "text-muted! text-small!",
          success: "[&_[data-icon]]:text-success-soft-foreground",
          error: "[&_[data-icon]]:text-danger",
          warning: "[&_[data-icon]]:text-warning-soft-foreground",
          info: "[&_[data-icon]]:text-info-soft-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
