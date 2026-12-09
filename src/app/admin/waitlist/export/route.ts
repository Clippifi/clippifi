import { requireAdmin } from "@/server/admin";
import { audit, exportRows } from "@/server/admin-waitlist";
import { db } from "@/server/db";
import { csvRow, STATUS_LABEL, WAITLIST_ROLES, WAITLIST_TABS, type WaitlistStatus } from "@/lib/admin-waitlist";

// The waitlist as a CSV, following the page's current filter. Admins only; every export is
// logged with its filter and row count.
export async function GET(request: Request) {
  const { user } = await requireAdmin();
  const params = new URL(request.url).searchParams;
  const tab = WAITLIST_TABS.find((t) => t === params.get("tab")) ?? "waiting";
  const role = WAITLIST_ROLES.find((r) => r === params.get("role")) ?? "all";
  const q = (params.get("q") ?? "").slice(0, 100);

  const rows = await exportRows(db, { tab, role, q });
  await audit(db, { actor: user.email, action: "export", after: { tab, role, q, rows: rows.length } });

  const lines = [
    csvRow(["Name", "Email", "Role", "Signed up", "Status", "Invited at"]),
    ...rows.map((r) =>
      csvRow([
        r.name,
        r.email,
        r.role,
        r.createdAt.toISOString(),
        STATUS_LABEL[r.status as WaitlistStatus] ?? r.status,
        r.invitedAt?.toISOString() ?? "",
      ]),
    ),
  ];
  const date = new Date().toISOString().slice(0, 10);
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="waitlist-${tab}-${role}-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
