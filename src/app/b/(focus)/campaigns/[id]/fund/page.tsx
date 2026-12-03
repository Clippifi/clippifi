import { redirect } from "next/navigation";

// Fund is a popup now (design review 1C/7A). Old links to this page open it over Campaigns, or
// over the wizard for a draft straight from it, so nothing breaks.
export default async function FundPage({ params, searchParams }: PageProps<"/b/campaigns/[id]/fund">) {
  const { id } = await params;
  const { demo, draft } = await searchParams;
  const q = new URLSearchParams();
  if (id === "new") {
    if (typeof draft === "string") q.set("draft", draft);
    q.set("fund", "new");
  } else q.set("fund", id);
  if (typeof demo === "string") q.set("demo", demo);
  redirect(id === "new" && typeof draft === "string" ? `/b/campaigns/new?${q}` : `/b/campaigns?${q}`);
}
