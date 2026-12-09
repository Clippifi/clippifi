"use client";

import { usePathname } from "next/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

// Inside the app, creator (/c), brand (/b) and admin alike, the theme follows the system, with one
// switch in either Settings (it's one person's account, so one choice). The public site
// (landing, legal, sign-in) is always light.
const APP_ROUTES = /^\/(c|b|admin)(\/|$)/;

export function ThemeProvider(props: ComponentProps<typeof NextThemesProvider>) {
  const pathname = usePathname();
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      storageKey="clippifi-theme"
      disableTransitionOnChange
      forcedTheme={APP_ROUTES.test(pathname) ? undefined : "light"}
      {...props}
    />
  );
}
