"use client";

import { parseAsStringLiteral, useQueryState } from "nuqs";
import { StickyTabs } from "@/components/app/header-action";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TABS = ["brand", "appearance"] as const;

// Brand settings split by underline tabs on top (DESIGN.md tab rule): the brand itself, and how
// the app looks. The tab lives in the address, so Back and reload keep it (State rule).
export function BrandSettingsTabs({ brand, appearance }: { brand: React.ReactNode; appearance: React.ReactNode }) {
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(TABS).withDefault("brand"));
  return (
    <div className="flex flex-col gap-5">
      <StickyTabs>
        <Tabs value={tab} onValueChange={(v) => setTab(v === "brand" ? null : (v as (typeof TABS)[number]))}>
          <TabsList aria-label="Settings">
            <TabsTrigger value="brand">Brand</TabsTrigger>
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
          </TabsList>
        </Tabs>
      </StickyTabs>
      {tab === "brand" ? brand : appearance}
    </div>
  );
}
