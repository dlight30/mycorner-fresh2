import Stars from "./Stars";
import { createClient } from "@supabase/supabase-js";
type Review = { id: string; rating: number; body: string; display_name: string | null; profession: string | null; website_username: string | null; created_at: string };
/** Public testimonials. Reads only approved reviews through the database's public functions. With none yet (or before migration 010 is applied) it shows nothing invented. */
export default async function ReviewsSection() {
  // Approved reviews are public, so this uses a plain anonymous client (no cookies). That lets the homepage be served as a static page, refreshed every few minutes.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY; if (!url || !key) return null;
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const [stats, list] = await Promise.all([sb.rpc("review_stats"), sb.rpc("public_reviews", { p_limit: 12 })]);
  if (stats.error || list.error) return null;
  const s = (stats.data as { average: number | string; total: number }[] | null)?.[0]; const reviews = (list.data ?? []) as Review[];
  const total = Number(s?.total ?? 0); const avg = Number(s?.average ?? 0);
  return (
    <section id="reviews" className="mx-auto max-w-6xl px-5 pb-24" aria-labelledby="reviews-h">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div><h2 id="reviews-h" className="text-3xl font-semibold tracking-tight">What people say</h2><p className="mt-2 max-w-lg text-mist">Honest reviews from people who use My Corner.</p></div>
        {total > 0 && <div className="glass-solid flex items-center gap-4 px-5 py-4"><p className="text-4xl font-semibold tracking-tight">{avg.toFixed(1)}</p><div><Stars value={avg} size={22} /><p className="mt-1 text-sm text-mist">{total} review{total === 1 ? "" : "s"}</p></div></div>}
      </div>
      {total === 0 ? <p className="glass-solid mt-8 p-8 text-center text-mist">No reviews yet. They appear here once members share their experience.</p> : (
        <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => (
            <li key={r.id} className="glass-solid flex flex-col p-6">
              <Stars value={r.rating} size={18} />
              <blockquote className="mt-4 flex-1 whitespace-pre-line break-words leading-relaxed">{r.body}</blockquote>
              <footer className="mt-5 border-t border-white/70 pt-4 text-sm"><p className="font-medium">{r.display_name ?? "My Corner member"}</p>{r.profession && <p className="text-mist">{r.profession}</p>}{r.website_username && <a href={`/${r.website_username}`} className="mt-1 inline-block font-medium text-steel underline">View their page</a>}</footer>
            </li>))}
        </ul>)}
    </section>
  );
}
