"use client";

import { createElement, useState } from "react";
import { fieldClass } from "@/components/app/form-field";
import { Check, ChevronDown, Music, Scissors, Stamp, Video, type IconComponent } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Command, CommandItem, CommandList } from "@/components/ui/command";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import type { CampaignType } from "@/lib/sample-data";
import { cn } from "@/lib/utils";

export const CAMPAIGN_TYPES: { value: CampaignType; label: string; icon: IconComponent }[] = [
  { value: "clipping", label: "Clipping", icon: Scissors },
  { value: "ugc", label: "UGC", icon: Video },
  { value: "sound", label: "Sound", icon: Music },
  { value: "logo", label: "Logo", icon: Stamp },
];
const BY_VALUE = Object.fromEntries(CAMPAIGN_TYPES.map((t) => [t.value, t])) as Record<CampaignType, (typeof CAMPAIGN_TYPES)[number]>;

export function TypeIcon({ type, className }: { type: CampaignType; className?: string }) {
  return createElement(BY_VALUE[type].icon, { className });
}

/** The picked types in list order, as "Clipping, Sound". */
export const typesLabel = (types: CampaignType[]) =>
  CAMPAIGN_TYPES.filter((t) => types.includes(t.value))
    .map((t) => t.label)
    .join(", ");

// What creators make: one or more types, ticked in a list with icons. A popover on wide
// screens, a bottom sheet on phones. Stays open while ticking, so several are quick to pick.
export function TypesPicker({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: CampaignType[];
  onChange: (value: CampaignType[]) => void;
  invalid?: { "aria-invalid": true; "aria-describedby": string } | Record<string, never>;
}) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const picked = CAMPAIGN_TYPES.filter((t) => value.includes(t.value));
  const toggle = (t: CampaignType) => onChange(value.includes(t) ? value.filter((v) => v !== t) : [...value, t]);

  const trigger = (
    <button
      id={id}
      type="button"
      role="combobox"
      aria-expanded={open}
      aria-haspopup="listbox"
      className={cn(fieldClass, "flex min-h-11 w-full items-center gap-2.5 border px-3.5 py-2 text-left", picked.length === 0 && "text-muted-foreground")}
      {...invalid}
    >
      <span className="flex min-w-0 flex-1 flex-wrap gap-x-3 gap-y-1">
        {picked.length === 0
          ? "Choose types"
          : picked.map((t) => (
              <span key={t.value} className="flex items-center gap-1.5">
                <TypeIcon type={t.value} className="size-4.5 shrink-0" />
                {t.label}
              </span>
            ))}
      </span>
      <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
    </button>
  );

  const list = (
    <Command>
      <CommandList aria-multiselectable className={isMobile ? "max-h-[60svh]" : undefined}>
        {CAMPAIGN_TYPES.map((t) => {
          const on = value.includes(t.value);
          return (
            <CommandItem key={t.value} value={t.label} aria-checked={on} onSelect={() => toggle(t.value)}>
              <TypeIcon type={t.value} className="text-muted-foreground" />
              <span className="flex-1">{t.label}</span>
              <Check className={cn("size-4", !on && "invisible")} />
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
        <DrawerContent className="gap-2 px-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <DrawerTitle className="px-3 pt-2 pb-1 text-subhead font-semibold">Types</DrawerTitle>
          {list}
          <Button variant="secondary" className="mx-2" onClick={() => setOpen(false)}>
            Done
          </Button>
        </DrawerContent>
      </Drawer>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-56 p-0">
        {list}
      </PopoverContent>
    </Popover>
  );
}
