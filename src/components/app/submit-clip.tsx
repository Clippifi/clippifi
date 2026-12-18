"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { parseAsString, useQueryState } from "nuqs";
import { useTabState } from "@/hooks/use-tab-state";
import { RadioGroup, RadioGroupItem } from "@/components/animate-ui/components/radix/radio-group";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RateChip } from "@/components/app/campaign-card";
import { EmptyState } from "@/components/app/empty-state";
import { Notice } from "@/components/app/notice";
import { ConnectTikTokButton } from "@/components/app/tiktok-connect-buttons";
import { CheckCircle, Compass, ErrorCircle, Play, Timer, Upload } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { clipChecksPass, pastedLinkChecks, pickedVideoChecks, type ClipCheck } from "@/lib/clip-checks";
import { checkClipLinks } from "@/lib/clip-links";
import { formatAge, minutesLeftToSubmit } from "@/lib/format";
import type { Campaign, RecentVideo } from "@/lib/sample-data";
import { cn } from "@/lib/utils";
import { clipCoverStyle } from "@/lib/clip-cover";

const rowClass =
  "flex min-w-0 cursor-pointer items-center gap-3 px-3 py-3 transition-colors has-data-[state=checked]:bg-default/70 has-disabled:cursor-not-allowed";

export function SubmitClip({
  campaigns,
  initialCampaignId,
  videos,
  tiktokConnected,
  now,
}: {
  campaigns: Campaign[];
  initialCampaignId?: string;
  videos: RecentVideo[];
  tiktokConnected: boolean;
  now: Date;
}) {
  // The campaign lives in the web address (?campaign=); the half-done pick stays in the tab, so
  // leaving to copy a TikTok link and coming back keeps it.
  const [wanted, setCampaignId] = useQueryState("campaign", parseAsString.withDefault(initialCampaignId ?? ""));
  const campaignId = campaigns.some((c) => c.id === wanted) ? wanted : (campaigns[0]?.id ?? "");
  const [source, setSource] = useTabState<"recent" | "paste">("clippifi:submit:source", "recent");
  const [videoId, setVideoId] = useTabState("clippifi:submit:video", "");
  const [pasted, setPasted] = useTabState("clippifi:submit:pasted", "");
  const [submitted, setSubmitted] = useState(0);

  const campaign = campaigns.find((c) => c.id === campaignId);
  const links = useMemo(() => checkClipLinks(pasted, campaign?.platforms ?? []), [pasted, campaign]);
  const goodLinks = links.filter((l) => l.ok).length;
  const picked = videos.find((v) => v.id === videoId);
  const checks =
    source === "recent"
      ? pickedVideoChecks({
          picked: picked ? { minutesLeft: minutesLeftToSubmit(picked.postedAt, now), alreadySubmitted: picked.alreadySubmitted } : null,
          tiktokConnected,
          campaignAcceptsTikTok: campaign?.platforms.includes("tiktok") ?? false,
        })
      : pastedLinkChecks(links);
  const count = !clipChecksPass(checks) ? 0 : source === "recent" ? 1 : goodLinks;

  if (campaigns.length === 0) {
    return (
      <div className="rounded-card bg-surface">
        <EmptyState
          icon={<Compass />}
          title="Join a campaign first"
          description="Pick a campaign you like, join it, then come back with your clip."
          action={
            <Button variant="brand" asChild>
              <Link href="/c/campaigns">Find a campaign</Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (submitted > 0) {
    return (
      <div className="rounded-card bg-surface">
        <EmptyState
          icon={<CheckCircle />}
          title={submitted === 1 ? "Clip submitted" : `${submitted} clips submitted`}
          description="Views count from now. The brand decides within 72 hours of it reaching the minimum."
          action={
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button asChild>
                <Link href="/c/submissions">View submissions</Link>
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setSubmitted(0);
                  setVideoId("");
                  setPasted("");
                }}
              >
                Submit another
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Notice tone="info" title="Submit within 30 minutes of posting.">
        Later clips can&apos;t earn.
      </Notice>

      <Step number={1} title="Campaign">
        <RadioGroup
          value={campaignId}
          onValueChange={setCampaignId}
          aria-label="Campaign"
          className="grid-cols-1 gap-0 divide-y divide-separator overflow-hidden rounded-inner bg-surface shadow-surface"
        >
          {campaigns.map((c) => (
            <label key={c.id} className={rowClass}>
              <RadioGroupItem value={c.id} />
              <span
                className="size-11 shrink-0 rounded-thumb"
                style={{ backgroundImage: `linear-gradient(135deg, ${c.banner.from}, ${c.banner.to})` }}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body font-medium">{c.title}</span>
                <span className="block truncate text-caption text-muted">{c.brand.name}</span>
              </span>
              <RateChip campaign={c} className="hidden sm:inline-flex" />
            </label>
          ))}
        </RadioGroup>
      </Step>

      <Step number={2} title="Your clip">
        <Tabs value={source} onValueChange={(v) => setSource(v as typeof source)}>
          <TabsList aria-label="How to add your clip">
            <TabsTrigger value="recent">Recent videos</TabsTrigger>
            <TabsTrigger value="paste">Paste links</TabsTrigger>
          </TabsList>
        </Tabs>

        {source === "recent" ? (
          <div className="flex flex-col gap-3">
            {!tiktokConnected && (
              <div className="flex flex-col gap-3 rounded-inner border border-dashed border-separator p-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-small leading-5 text-muted">Connect TikTok to see your own videos here. These are samples.</p>
                <ConnectTikTokButton className="shrink-0" />
              </div>
            )}
            <RadioGroup
              value={videoId}
              onValueChange={setVideoId}
              aria-label="Recent videos"
              className="grid-cols-1 gap-0 divide-y divide-separator overflow-hidden rounded-inner bg-surface shadow-surface"
            >
              {videos.map((video) => (
                <VideoRow key={video.id} video={video} now={now} />
              ))}
            </RadioGroup>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <Textarea
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder="Paste one or more clip links, one per line"
              aria-label="Clip links"
              rows={4}
              className="min-h-28 rounded-inner border-separator bg-transparent px-3.5 py-3 text-body dark:bg-transparent"
            />
            {links.length > 0 && (
              <ul className="divide-y divide-separator rounded-inner bg-surface shadow-surface">
                {links.map((link, i) => (
                  <li key={`${link.url}-${i}`} className="flex items-start gap-2.5 px-3 py-2.5">
                    {link.ok ? (
                      <CheckCircle className="mt-px size-[1.125rem] shrink-0 text-success-soft-foreground" />
                    ) : (
                      <ErrorCircle className="mt-px size-[1.125rem] shrink-0 text-danger" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-small font-medium">{link.url}</span>
                      <span className="block text-caption leading-[1.125rem] text-muted">{link.ok ? "Ready to submit" : link.reason}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <ClipChecks checks={checks} />
      </Step>

      {/* The button keeps its own size on the right (no full-width buttons on phones). */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-caption leading-[1.125rem] text-muted">Keep every clip public for about 33 days to get paid in full.</p>
        <Button variant="brand" size="lg" disabled={count === 0} onClick={() => {
          setSubmitted(count);
          setVideoId("");
          setPasted("");
        }} className="shrink-0 self-end">
          <Upload />
          {count > 1 ? `Submit ${count} clips` : "Submit clip"}
        </Button>
      </div>
    </div>
  );
}

// Ticks off live as the creator picks a clip, so there are no surprises after submitting.
function ClipChecks({ checks }: { checks: ClipCheck[] }) {
  return (
    <div className="flex flex-col gap-2 border-t border-separator pt-4">
      <h3 className="text-small font-medium">Every clip is checked for</h3>
      <ul aria-live="polite" className="flex flex-col gap-2">
        {checks.map((check) => (
          <li key={check.id} className="flex items-start gap-2.5 text-small leading-5">
            <CheckIcon state={check.state} />
            <span className={cn("min-w-0 flex-1", check.state === "idle" && "text-muted")}>
              {check.label}
              {check.detail && (
                <span className={cn("block text-caption leading-[1.125rem]", check.state === "fail" ? "text-danger" : "text-muted")}>
                  {check.detail}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CheckIcon({ state }: { state: ClipCheck["state"] }) {
  if (state === "pass") return <CheckCircle className="size-5 shrink-0 text-success-soft-foreground" aria-label="Passed" />;
  if (state === "fail") return <ErrorCircle className="size-5 shrink-0 text-danger" aria-label="Failed" />;
  if (state === "later") return <Timer className="size-5 shrink-0 text-muted" aria-label="Checked when you submit" />;
  return <span aria-label="Not checked yet" className="m-0.5 size-4 shrink-0 rounded-full border-[1.5px] border-separator" />;
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-card bg-surface p-4 sm:p-4">
      <h2 className="flex items-center gap-2.5 text-subhead leading-6 font-semibold ">
        <span className="flex size-7 items-center justify-center rounded-full border border-separator text-caption tabular-nums">{number}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function VideoRow({ video, now }: { video: RecentVideo; now: Date }) {
  const minutesLeft = minutesLeftToSubmit(video.postedAt, now);
  const disabled = video.alreadySubmitted || minutesLeft === 0;
  return (
    <label className={rowClass}>
      <RadioGroupItem value={video.id} disabled={disabled} />
      <span
        className={cn("flex aspect-[3/4] w-11 shrink-0 items-center justify-center rounded-thumb text-white", disabled && "opacity-50")}
        style={clipCoverStyle(video.coverHue, "linear-gradient(rgb(0 0 0 / 0.25), rgb(0 0 0 / 0.25))")}
      >
        <Play className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate text-body font-medium", disabled && "text-muted")}>{video.title}</span>
        <span className="block truncate text-caption text-muted">
          {video.alreadySubmitted ? (
            "Already submitted"
          ) : minutesLeft === 0 ? (
            "Posted over 30 minutes ago"
          ) : (
            <>
              {/* Phones: the time left moves here so the title keeps its room. */}
              <span className={cn("font-semibold sm:hidden", minutesLeft <= 10 ? "text-warning-soft-foreground" : "text-success-soft-foreground")}>{minutesLeft} min left · </span>
              Posted {formatAge(video.postedAt, now)} ago
            </>
          )}
        </span>
      </span>
      {!disabled && (
        <Badge variant={minutesLeft <= 10 ? "warning" : "success"} className="hidden shrink-0 tabular-nums sm:inline-flex">
          <Timer />
          {minutesLeft} min left
        </Badge>
      )}
    </label>
  );
}
