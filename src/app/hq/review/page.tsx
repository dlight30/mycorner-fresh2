import Link from "next/link";
import ReviewForm, { type MyReview } from "@/components/ReviewForm";
import { requireAccount } from "@/lib/account-server";
import type { Profile } from "@/lib/profile";
export const dynamic = "force-dynamic";
export const metadata = { title: "Review My Corner" };
export default async function Page() {
  const { sb, user, profile: prof } = await requireAccount();
  const [{ data: existing }, { data: eligible }, { data: pf }, { data: bp }] = await Promise.all([
    sb.from("app_reviews").select("rating, body, show_name, show_profession, show_website, status").eq("user_id", user!.id).maybeSingle(),
    sb.rpc("review_eligible", { uid: user!.id }), sb.from("portfolio_profiles").select("published").eq("user_id", user!.id).maybeSingle(), sb.from("business_profiles").select("published").eq("user_id", user!.id).maybeSingle()]);
  const p = prof as Profile; const mine = existing as MyReview | null;
  return (
    <div className="max-w-xl space-y-5"><h1 className="text-3xl font-semibold tracking-tight">Review My Corner</h1>
      <p className="text-sm text-mist">Tell others what My Corner is like. Reviews are checked before they appear on the website.</p>
      {!eligible && !mine ? <div className="glass-solid space-y-3 p-6"><p>Reviews open once you have used My Corner: add a project or item, or publish your page.</p><Link href="/hq" className="btn">Back to Corner HQ</Link></div>
        : <ReviewForm userId={user!.id} existing={mine} name={p.full_name} profession={p.category} hasSite={!!(pf as { published: boolean } | null)?.published || !!(bp as { published: boolean } | null)?.published} />}
    </div>
  );
}
