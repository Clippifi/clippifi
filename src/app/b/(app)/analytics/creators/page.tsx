import { redirect } from "next/navigation";

// All creators moved to Creators in the brand nav (2026-12-15). Old links keep their filters; they
// meant the last 30 days when no range was set, Creators' default is all time.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    for (const v of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, v);
  }
  if (!params.has("range")) params.set("range", "30d");
  redirect(`/b/creators?${params.toString()}`);
}
