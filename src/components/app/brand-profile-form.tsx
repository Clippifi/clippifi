"use client";

import { useTabState } from "@/hooks/use-tab-state";
import { toast } from "sonner";
import { fieldClass, FormField as Field, textareaClass } from "@/components/app/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CORE_CATEGORIES } from "@/lib/categories";

const DESCRIPTION_MAX = 300;

type Profile = { name: string; website: string; industry: string; description: string; country: string; billingEmail: string };

// The brand profile creators see on campaign pages: name, website, industry and a short line
// about the brand. One brand per account in v1.
export function BrandProfileForm({ initial }: { initial: Profile }) {
  // SAMPLE: kept on this device until the engine stores brand profiles (E2), so edits survive leaving.
  const [profile, setProfile] = useTabState("clippifi:brand:profile", initial, "device");
  const set = (key: keyof Profile) => (value: string) => setProfile((p) => ({ ...p, [key]: value }));
  const changed = JSON.stringify(profile) !== JSON.stringify(initial);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.billingEmail.trim());
  const valid = profile.name.trim().length >= 2 && profile.industry !== "" && emailOk;

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        // SAMPLE: saved locally until the engine stores brand profiles (E2).
        toast.success("Brand profile saved");
      }}
    >
      <Field label="Brand name" htmlFor="brand-name">
        <Input id="brand-name" value={profile.name} maxLength={60} onChange={(e) => set("name")(e.target.value)} className={fieldClass} />
      </Field>
      <Field label="Website" htmlFor="brand-website" hint="Optional. Shown on your campaigns.">
        <Input
          id="brand-website"
          inputMode="url"
          placeholder="yourbrand.com"
          value={profile.website}
          onChange={(e) => set("website")(e.target.value)}
          className={fieldClass}
        />
      </Field>
      <Field label="Industry">
        <Select value={profile.industry} onValueChange={set("industry")}>
          <SelectTrigger aria-label="Industry" className={`${fieldClass} data-[size=default]:h-11`}>
            <SelectValue placeholder="Choose your industry" />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {CORE_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="About your brand" htmlFor="brand-about" hint={`${profile.description.length}/${DESCRIPTION_MAX}`}>
        <Textarea
          id="brand-about"
          rows={3}
          maxLength={DESCRIPTION_MAX}
          value={profile.description}
          onChange={(e) => set("description")(e.target.value)}
          className={textareaClass}
        />
      </Field>
      {/* One login per brand in v1: invoices and receipts reach the finance team by email. */}
      <Field label="Billing email" htmlFor="brand-billing" hint="Invoices and receipts go here.">
        <Input
          id="brand-billing"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="accounts@yourbrand.com"
          value={profile.billingEmail}
          onChange={(e) => set("billingEmail")(e.target.value)}
          aria-invalid={profile.billingEmail !== "" && !emailOk}
          className={fieldClass}
        />
      </Field>
      <Field label="Country" hint="Brands pay from Nigeria for now.">
        <Select value={profile.country} disabled>
          <SelectTrigger aria-label="Country" className={`${fieldClass} data-[size=default]:h-11`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Nigeria">Nigeria</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={!changed || !valid}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
