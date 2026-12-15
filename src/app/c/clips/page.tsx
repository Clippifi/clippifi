import { redirect } from "next/navigation";

// "My clips" is now Submissions (2026-12-16). Old links keep their tab.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    for (const v of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, v);
  }
  const q = params.toString();
  redirect(`/c/submissions${q ? `?${q}` : ""}`);
}
