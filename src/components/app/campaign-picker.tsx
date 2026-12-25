"use client";

import { useState } from "react";
import { Check, ChevronDown, Megaphone } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export type CampaignOption = { id: string; title: string; /** One short fact on the right: "Ended", "$50.00". */ aside?: string };

/**
 * Pick one campaign or all of them (value "all"). "filter": the outlined pill of a filter row
 * (Analytics). "quiet": plain text in a card's header (Home → Budget).
 */
export function CampaignPicker({ campaigns, value, onChange, look = "filter" }: { campaigns: CampaignOption[]; value: string; onChange: (id: string) => void; look?: "filter" | "quiet" }) {
  const [open, setOpen] = useState(false);
  const current = campaigns.find((c) => c.id === value);
  const quiet = look === "quiet";
  const pick = (id: string) => {
    onChange(id);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={quiet ? "ghost" : "outline"}
          size={quiet ? "sm" : "default"}
          aria-label={`Campaign: ${current?.title ?? "All campaigns"}`}
          // Quiet: pulled into the header's padding, so the card's header keeps its height.
          className={quiet ? "tap-target relative -my-1.5 -mr-2 h-7 min-w-0 shrink px-2 text-caption" : "max-w-64 shrink-0"}
        >
          {!quiet && <Megaphone />}
          <span className="truncate">{current?.title ?? "All campaigns"}</span>
          <ChevronDown className="size-3.5 text-muted" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align={quiet ? "end" : "start"} className="w-72 p-0">
        <Command>
          {campaigns.length > 8 && <CommandInput placeholder="Search campaigns" />}
          <CommandList>
            <CommandEmpty>No campaign found.</CommandEmpty>
            <CommandGroup>
              <CommandItem value="all campaigns" onSelect={() => pick("all")}>
                <span className="flex-1">All campaigns</span>
                {!current && <Check className="size-4" />}
              </CommandItem>
              {campaigns.map((c) => (
                <CommandItem key={c.id} value={`${c.title} ${c.id}`} onSelect={() => pick(c.id)}>
                  {/* Whole names: campaigns often differ only at the end ("season 4", "season 5"). */}
                  <span className="line-clamp-2 min-w-0 flex-1">{c.title}</span>
                  {c.aside && <span className="text-caption text-muted tabular-nums">{c.aside}</span>}
                  {current?.id === c.id && <Check className="size-4" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
