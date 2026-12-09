"use client";

import { createElement, useRef } from "react";
import { Link as LinkIcon, Plus, ServiceIcons, Trash } from "@/components/icons";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import type { LinkItem } from "@/lib/campaign-draft";
import { linkService, parseWebUrl, SERVICE_NAME, type LinkService } from "@/lib/link-kind";
import { cn } from "@/lib/utils";

// A list of links, one per row, on our shadcn input group. Each row shows the service's logo as
// soon as the link is recognised (Drive, Docs, Notion, Dropbox, YouTube…); a link we don't know
// asks for a name on the right. A finished last row offers + for another; other rows can be
// removed. Used for every "add links" field in the campaign wizard.

const TINT: Partial<Record<LinkService, string>> = {
  drive: "text-[#1fa463]",
  docs: "text-[#4285f4]",
  sheets: "text-[#0f9d58]",
  slides: "text-[#f4b400]",
  dropbox: "text-[#0061ff]",
  youtube: "text-[#ff0033]",
  figma: "text-[#a259ff]",
  word: "text-[#185abd]",
  excel: "text-[#107c41]",
  powerpoint: "text-[#c43e1c]",
  linktree: "text-[#43e55e]",
};

const EMPTY: LinkItem = { url: "", label: "" };

export function LinkList({
  id,
  value,
  onChange,
  placeholder = "https://",
  invalid,
}: {
  id: string;
  value: LinkItem[];
  onChange: (links: LinkItem[]) => void;
  placeholder?: string;
  invalid?: { "aria-invalid": true; "aria-describedby": string } | Record<string, never>;
}) {
  const rows = value.length > 0 ? value : [EMPTY];
  const list = useRef<HTMLDivElement>(null);

  // One empty row is the same as no links, so an untouched field leaves the draft empty.
  const commit = (next: LinkItem[]) => onChange(next.length === 1 && next[0].url === "" && next[0].label === "" ? [] : next);
  const update = (i: number, patch: Partial<LinkItem>) => commit(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const remove = (i: number) => {
    commit(rows.filter((_, j) => j !== i));
    requestAnimationFrame(() => list.current?.querySelectorAll<HTMLInputElement>("input[type=url]")[Math.max(0, i - 1)]?.focus());
  };
  const add = () => {
    commit([...rows, EMPTY]);
    requestAnimationFrame(() => [...(list.current?.querySelectorAll<HTMLInputElement>("input[type=url]") ?? [])].at(-1)?.focus());
  };

  return (
    <div ref={list} className="flex flex-col gap-2">
      {rows.map((row, i) => {
        const valid = parseWebUrl(row.url) !== null;
        const service = linkService(row.url);
        const last = i === rows.length - 1;
        const rowId = i === 0 ? id : `${id}-${i}`;
        return (
          <InputGroup key={i} className="h-11 rounded-inner border-hairline bg-transparent dark:bg-transparent">
            <InputGroupAddon className="pl-3.5">
              {service ? (
                createElement(ServiceIcons[service], { className: cn("size-5", TINT[service]), "aria-label": SERVICE_NAME[service] })
              ) : (
                <LinkIcon className="size-4.5 text-muted-foreground" />
              )}
            </InputGroupAddon>
            <InputGroupInput
              id={rowId}
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              placeholder={placeholder}
              value={row.url}
              onChange={(e) => update(i, { url: e.target.value })}
              onKeyDown={(e) => {
                // Enter on a finished last row adds the next one instead of leaving the step.
                if (e.key === "Enter" && last && valid) {
                  e.preventDefault();
                  add();
                }
              }}
              className="text-body"
              aria-label={i === 0 ? undefined : `Link ${i + 1}`}
              {...(i === 0 ? invalid : {})}
            />
            <InputGroupAddon align="inline-end" className="gap-1 pr-1.5">
              {service && <span className="hidden pr-1 text-caption text-muted-foreground sm:inline">{SERVICE_NAME[service]}</span>}
              {valid && !service && (
                <input
                  aria-label={`Name for link ${i + 1}`}
                  placeholder="Name"
                  maxLength={40}
                  value={row.label}
                  onChange={(e) => update(i, { label: e.target.value })}
                  // The addon focuses the link box when clicked; keep focus here instead.
                  onClick={(e) => e.stopPropagation()}
                  className="h-8 w-24 rounded-thumb bg-muted px-2.5 text-small outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50 sm:w-32"
                />
              )}
              {rows.length > 1 && (
                <InputGroupButton size="icon-sm" aria-label={`Remove link ${i + 1}`} title="Remove link" onClick={() => remove(i)} className="rounded-full text-muted-foreground">
                  <Trash className="size-4" />
                </InputGroupButton>
              )}
              {last && valid && (
                <InputGroupButton size="icon-sm" variant="secondary" aria-label="Add another link" title="Add another link" onClick={add} className="rounded-full">
                  <Plus className="size-4" />
                </InputGroupButton>
              )}
            </InputGroupAddon>
          </InputGroup>
        );
      })}
    </div>
  );
}

/** One saved link, read-only: the service's logo and its name (or the brand's label, or the site). */
export function LinkBadge({ url, label }: LinkItem) {
  const service = linkService(url);
  const host = parseWebUrl(url)?.hostname.replace(/^www\./, "") ?? url;
  const name = label.trim() || (service ? SERVICE_NAME[service] : host);
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex h-9 max-w-full items-center gap-2 rounded-full bg-muted pr-3.5 pl-2.5 text-small font-medium transition-colors hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_7%)] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      {service ? (
        createElement(ServiceIcons[service], { className: cn("size-4.5 shrink-0", TINT[service]) })
      ) : (
        <LinkIcon className="size-4 shrink-0 text-muted-foreground" />
      )}
      <span className="truncate">{name}</span>
    </a>
  );
}
