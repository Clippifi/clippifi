"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

// Our tabs: Radix for behaviour (same base as the rest of src/components/ui), motion for the
// sliding indicator. The look follows ndekoui's tabs, in our tokens. One rule on every page
// (DESIGN.md, Tabs):
//   underline (default): peer views of the same page or section. Primary level, at the top.
//   segmented: views or states of the exact same content. Secondary level, inside underline tabs.

type TabsVariant = "underline" | "segmented";

const RootContext = createContext<{ value?: string; id: string }>({ id: "" });
const ListContext = createContext<TabsVariant>("underline");

function Tabs({ value, defaultValue, onValueChange, className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  // Track the active tab here too (controlled or not), so the trigger knows where the indicator goes.
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;
  const id = useId();
  return (
    <RootContext.Provider value={{ value: current, id }}>
      <TabsPrimitive.Root
        data-slot="tabs"
        value={current}
        onValueChange={(next) => {
          if (value === undefined) setOwn(next);
          onValueChange?.(next);
        }}
        className={cn("flex flex-col gap-3", className)}
        {...props}
      />
    </RootContext.Provider>
  );
}

const LIST: Record<TabsVariant, string> = {
  underline: "flex w-full items-center gap-6 border-b border-border",
  // Never wider than the page: a row that can't fit scrolls inside its own lane (no scrollbar),
  // with a fade at the edge that has more (data-more), instead of running off the screen.
  segmented: cn(
    "inline-flex w-fit max-w-full items-center overflow-x-auto rounded-[calc(var(--radius)*2.5)] bg-fill p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
    "data-[more=end]:[mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)]",
    "data-[more=start]:[mask-image:linear-gradient(to_left,black_calc(100%-28px),transparent)]",
    "data-[more=both]:[mask-image:linear-gradient(to_right,transparent,black_28px,black_calc(100%-28px),transparent)]",
  ),
};

function TabsList({ variant = "underline", className, ...props }: React.ComponentProps<typeof TabsPrimitive.List> & { variant?: TabsVariant }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState<"start" | "end" | "both" | undefined>();
  useEffect(() => {
    const el = ref.current;
    if (!el || variant !== "segmented") return;
    const check = () => {
      const start = el.scrollLeft > 1;
      const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      setMore(start && end ? "both" : start ? "start" : end ? "end" : undefined);
    };
    // Bring the chosen tab into view on load (it may sit past the edge).
    el.querySelector<HTMLElement>("[data-state=active]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    el.addEventListener("scroll", check, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", check);
    };
  }, [variant]);
  return (
    <ListContext.Provider value={variant}>
      <TabsPrimitive.List ref={ref} data-slot="tabs-list" data-variant={variant} data-more={more} className={cn(LIST[variant], className)} {...props} />
    </ListContext.Provider>
  );
}

// Phones get tighter segments (8px a side; the reference 71 uses about 10) so a row of four or five fits;
// from sm up, the roomier 14px.
const TRIGGER: Record<TabsVariant, string> = {
  underline: "h-9 px-0.5",
  // HeroUI tab: 32px, 16px sides (12px on phones so four or five fit), fully rounded.
  segmented: "h-8 rounded-3xl px-3 sm:px-4",
};

const INDICATOR: Record<TabsVariant, string> = {
  underline: "absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-foreground",
  segmented: "absolute inset-0 rounded-3xl bg-segment shadow-surface",
};

function TabsTrigger({ value, className, children, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  const root = useContext(RootContext);
  const variant = useContext(ListContext);
  const reduce = useReducedMotion();
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-tab"
      value={value}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 text-sm font-medium whitespace-nowrap text-muted outline-none select-none",
        "transition-[color,opacity] duration-150 hover:not-data-[state=active]:opacity-70 data-[state=active]:text-foreground",
        "focus-visible:ring-2 focus-visible:ring-focus/40 disabled:pointer-events-none disabled:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "[&_[data-count]]:tabular-nums [&_[data-count]]:font-normal [&_[data-count]]:text-muted",
        TRIGGER[variant],
        className,
      )}
      {...props}
    >
      {root.value === value && (
        <motion.span
          layoutId={`${root.id}-indicator`}
          aria-hidden
          className={INDICATOR[variant]}
          transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0, duration: 0.3 }}
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-1 sm:gap-1.5">{children}</span>
    </TabsPrimitive.Trigger>
  );
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-panel" className={cn("flex-1 outline-none", className)} {...props} />;
}

export { Tabs, TabsContent, TabsList, TabsTrigger, type TabsVariant };
