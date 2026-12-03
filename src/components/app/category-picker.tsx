"use client";

import { createElement, useState } from "react";
import { fieldClass } from "@/components/app/form-field";
import {
  Basketball,
  Briefcase,
  Check,
  ChevronDown,
  Cpu,
  CurrencyDollar,
  DiceFive,
  GameController,
  GraduationCap,
  HandsPraying,
  Heartbeat,
  Music,
  Newspaper,
  PaintBrush,
  ShoppingBag,
  Sun,
  Ticket,
  UserCircle,
  Clapperboard,
  type IconComponent,
} from "@/components/icons";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { CORE_CATEGORIES, type Category } from "@/lib/categories";
import { cn } from "@/lib/utils";

const ICONS: Record<Category, IconComponent> = {
  Entertainment: Clapperboard,
  Music,
  Gaming: GameController,
  Sports: Basketball,
  Technology: Cpu,
  Finance: CurrencyDollar,
  Business: Briefcase,
  Lifestyle: Sun,
  "Health and wellness": Heartbeat,
  Education: GraduationCap,
  Gambling: DiceFive,
  "Personal brand": UserCircle,
  "Consumer brand": ShoppingBag,
  "News and politics": Newspaper,
  Events: Ticket,
  "Arts and design": PaintBrush,
  "Faith and spirituality": HandsPraying,
};

/** The icon for a category (Entertainment's for anything unknown). */
export function CategoryIcon({ category, className }: { category: string; className?: string }) {
  return createElement(ICONS[category as Category] ?? Clapperboard, { className });
}

// One category per campaign, picked from a searchable list with icons (wizard plan, decision 7).
// A popover on wide screens, a bottom sheet on phones. Subcategories come later.
export function CategoryPicker({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: { "aria-invalid": true; "aria-describedby": string } | Record<string, never>;
}) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();

  const trigger = (
    <button
      id={id}
      type="button"
      role="combobox"
      aria-expanded={open}
      aria-haspopup="listbox"
      className={cn(fieldClass, "flex h-11 w-full items-center gap-2.5 border px-3.5 text-left", !value && "text-muted-foreground")}
      {...invalid}
    >
      {value && <CategoryIcon category={value} className="size-4.5 shrink-0" />}
      <span className="min-w-0 flex-1 truncate">{value || "Choose a category"}</span>
      <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
    </button>
  );

  const list = (
    <Command>
      <CommandInput placeholder="Search categories" autoFocus={!isMobile} />
      <CommandList className={isMobile ? "max-h-[60svh]" : undefined}>
        <CommandEmpty>No category matches.</CommandEmpty>
        {CORE_CATEGORIES.map((c) => {
          return (
            <CommandItem
              key={c}
              value={c}
              onSelect={() => {
                onChange(c);
                setOpen(false);
              }}
            >
              <CategoryIcon category={c} className="text-muted-foreground" />
              <span className="flex-1">{c}</span>
              {value === c && <Check className="size-4" />}
            </CommandItem>
          );
        })}
      </CommandList>
    </Command>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent className="px-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <DrawerTitle className="px-3 pt-2 pb-1 text-subhead font-semibold">Category</DrawerTitle>
          {list}
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-64 p-0">
        {list}
      </PopoverContent>
    </Popover>
  );
}
