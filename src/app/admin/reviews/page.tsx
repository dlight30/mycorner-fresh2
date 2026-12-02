import AdminReviewActions from "@/components/AdminReviewActions";
import Stars from "@/components/Stars";
import { requireAdmin } from "@/lib/plans-server";
export const dynamic = "force-dynamic";
type R = { id: string; user_id: string; rating: number; body: string; show_name: boolean; show_profession: boolean; show_website: boolean; status: "pending" | "approved" | "hidden"; created_at: string; updated_at: string };
const ORDER = { pending: 0, approved: 1, hidden: 2 };
export default async function Page() {
  const { sb } = await requireAdmin();
  const { data } = await sb.from("app_reviews").select("*").order("created_at", { ascending: false }).limit(300); const rows = ((data ?? []) as R[]).sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  const ids = rows.map((r) => r.user_id); const { data: names } = ids.length ? await sb.from("profiles").select("user_id, username, full_name").in("user_id", ids) : { data: [] };
  const approved = rows.filter((r) => r.status === "approved"); const avg = approved.length ? approved.reduce((n, r) => n + r.rating, 0) / approved.length : 0;
  return (
    <div className="space-y-5"><h1 className="text-2xl font-semibold">Reviews</h1>
      <p className="text-sm text-mist">{rows.filter((r) => r.status === "pending").length} waiting · {approved.length} public{approved.length ? ` · average ${avg.toFixed(1)}` : ""}. Only approved reviews appear on the website. Reviews are never edited here, only approved, hidden or removed.</p>
      {rows.length === 0 && <p className="glass-solid p-6 text-mist">No reviews yet.</p>}
      <ul className="space-y-3">{rows.map((r) => { const n = names?.find((x) => x.user_id === r.user_id); return (
        <li key={r.id} className="glass-solid p-5"><div className="flex flex-wrap items-center gap-3"><Stars value={r.rating} size={18} /><span className="rounded-full bg-steel/10 px-2.5 py-0.5 text-xs font-medium capitalize text-steel">{r.status}</span><span className="text-sm text-mist">{n ? `${n.full_name} (@${n.username})` : r.user_id.slice(0, 8)} · {new Date(r.updated_at).toLocaleDateString("en-NG")}</span></div>
          <p className="mt-3 whitespace-pre-line break-words">{r.body}</p><p className="mt-2 text-xs text-mist">Author allows showing: {[r.show_name && "name", r.show_profession && "profession", r.show_website && "website"].filter(Boolean).join(", ") || "nothing (shown anonymously)"}</p>
          <AdminReviewActions id={r.id} status={r.status} /></li>); })}</ul>
    </div>);
}
