import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { SignOutButton, ThemeChooser } from "@/components/app/settings-controls";
import { UserAvatar } from "@/components/app/user-avatar";
import Link from "next/link";
import { IconTile } from "@/components/app/icon-tile";
import { NameForm } from "@/components/app/name-form";
import { TikTokIcon } from "@/components/app/platform-icons";
import { ChevronRight } from "@/components/icons";
import { requireSession } from "@/server/session";

export const metadata: Metadata = { title: "Settings — Clippifi" };

export default async function SettingsPage() {
  const { user } = await requireSession();

  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid max-w-2xl gap-4">
        <SettingsSection title="Account">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-inner bg-surface-secondary p-3">
            <div className="flex min-w-0 items-center gap-3">
              <UserAvatar user={user} className="size-11" />
              <div className="min-w-0">
                <p className="truncate text-body font-medium">{user.name || "No name yet"}</p>
                <p className="truncate text-caption text-muted">{user.email}</p>
              </div>
            </div>
            <SignOutButton />
          </div>
          <NameForm mode="settings" current={user.name} />
        </SettingsSection>
        <SettingsSection title="Connections">
          <Link
            href="/c/connections"
            className="group flex items-center gap-3 rounded-inner bg-surface-secondary p-3 transition-colors hover:bg-surface-tertiary"
          >
            <IconTile size="sm" className="bg-[#161616] text-white">
              <TikTokIcon />
            </IconTile>
            <span className="flex-1 text-body font-medium">TikTok, Instagram and YouTube</span>
            <ChevronRight className="size-4 text-muted transition-colors group-hover:text-foreground" />
          </Link>
        </SettingsSection>
        <SettingsSection title="Appearance">
          <ThemeChooser />
        </SettingsSection>
      </div>
    </>
  );
}

function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-card bg-surface p-4">
      <h2 className="text-subhead leading-6 font-semibold ">{title}</h2>
      {children}
    </section>
  );
}
