import type { Metadata } from "next";
import { BrandSettingsTabs } from "@/components/app/brand-settings-tabs";
import { BrandProfileForm } from "@/components/app/brand-profile-form";
import { IconTile } from "@/components/app/icon-tile";
import { PageHeader } from "@/components/app/page-header";
import { SampleNotice } from "@/components/app/sample-notice";
import { ThemeChooser } from "@/components/app/settings-controls";
import { Bank } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { sampleBrand } from "@/lib/sample-brand";

export const metadata: Metadata = { title: "Brand settings — Clippifi" };

export default function BrandSettingsPage() {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <PageHeader title="Brand settings" />
        <SampleNotice />
      </div>
      <BrandSettingsTabs
        brand={
          <div className="grid max-w-2xl gap-4">
            <section className="flex flex-col gap-4 rounded-card bg-card p-5">
              <div>
                <h2 className="text-subhead leading-6 font-semibold tracking-[-0.01em]">
                  Brand profile
                </h2>
                <p className="text-small text-muted-foreground">
                  Creators see this on your campaigns.
                </p>
              </div>
              <BrandProfileForm
                initial={{
                  name: sampleBrand.name,
                  website: sampleBrand.website,
                  industry: sampleBrand.industry,
                  description: sampleBrand.description,
                  country: sampleBrand.country,
                  billingEmail: sampleBrand.billingEmail,
                }}
              />
            </section>

            <section className="flex flex-col gap-3 rounded-card bg-card p-5">
              <h2 className="text-subhead leading-6 font-semibold tracking-[-0.01em]">
                Business check
              </h2>
              <div className="flex items-center gap-3 rounded-inner border border-hairline p-3">
                <IconTile tone="muted" size="sm">
                  <Bank />
                </IconTile>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold">
                    Business verification (KYB)
                  </span>
                  <span className="block text-caption text-muted-foreground">
                    Once, before your first campaign.
                  </span>
                </span>
                {/* SAMPLE: the partner's check opens with real payments (E2). */}
                {sampleBrand.businessVerified ? (
                  <Badge variant="success">Verified</Badge>
                ) : (
                  <Badge variant="warning">To do</Badge>
                )}
              </div>
            </section>
          </div>
        }
        appearance={
          // One setting for the whole account: the same choice as in creator Settings.
          <section className="flex max-w-2xl flex-col gap-3 rounded-card bg-card p-5">
            <h2 className="text-subhead leading-6 font-semibold tracking-[-0.01em]">
              Theme
            </h2>
            <ThemeChooser />
          </section>
        }
      />
    </>
  );
}
