"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { StarIcon } from "./Stars";
export type MyReview = { rating: number; body: string; show_name: boolean; show_profession: boolean; show_website: boolean; status: "pending" | "approved" | "hidden" };
const STATUS: Record<MyReview["status"], string> = {
  pending: "Thanks. Your review is waiting for approval and will appear on the website once approved.",
  approved: "Your review is live on the website. If you edit it, it goes back for approval first.",
  hidden: "This review is not shown publicly.",
};
export default function ReviewForm({ userId, existing, name, profession, hasSite }: { userId: string; existing: MyReview | null; name: string; profession: string; hasSite: boolean }) {
  const router = useRouter();
  const [rating, setRating] = useState(existing?.rating ?? 0); const [body, setBody] = useState(existing?.body ?? "");
  const [showName, setShowName] = useState(existing?.show_name ?? false); const [showProf, setShowProf] = useState(existing?.show_profession ?? false); const [showSite, setShowSite] = useState(existing?.show_website ?? false);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    if (rating < 1) return setMsg({ ok: false, t: "Choose a star rating from 1 to 5." });
    if (body.trim().length < 10) return setMsg({ ok: false, t: "Please write at least 10 characters." });
    setBusy(true); const sb = createClient(); const row = { rating, body: body.trim(), show_name: showName, show_profession: showProf, show_website: showSite };
    const { error } = existing ? await sb.from("app_reviews").update(row).eq("user_id", userId) : await sb.from("app_reviews").insert({ ...row, user_id: userId });
    setBusy(false);
    if (error) return setMsg({ ok: false, t: error.code === "23505" ? "You have already reviewed My Corner. Refresh to edit your review." : /row-level security/i.test(error.message) ? "Reviews open once you have added something to your page." : error.message });
    setMsg({ ok: true, t: existing ? "Review updated. It will be checked again before it shows." : "Thank you. Your review will appear once it is approved." }); router.refresh();
  }
  async function remove() {
    if (!confirm("Delete your review? You can write a new one later.")) return;
    setBusy(true); const { error } = await createClient().from("app_reviews").delete().eq("user_id", userId); setBusy(false);
    if (error) return setMsg({ ok: false, t: error.message }); setRating(0); setBody(""); setShowName(false); setShowProf(false); setShowSite(false); setMsg({ ok: true, t: "Review deleted." }); router.refresh();
  }
  const chk = "flex min-h-[44px] items-center gap-3 text-sm";
  return (
    <form onSubmit={save} className="glass-solid space-y-5 p-6" noValidate>
      {existing && <p role="status" className="rounded-2xl bg-steel/10 px-4 py-3 text-sm">{STATUS[existing.status]}</p>}
      <fieldset><legend className="text-sm font-medium">Your rating</legend>
        <div className="mt-2 flex items-center gap-1" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/60"><StarIcon size={30} className={rating >= n ? "text-amber-500" : "text-steel/25"} /></button>)}
        </div></fieldset>
      <label className="block text-sm font-medium">Your experience
        <textarea className="field mt-1.5 min-h-[130px]" value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder="What do you use My Corner for, and how has it worked for you?" />
        <span className="mt-1 block text-right text-xs font-normal text-mist">{body.length}/500</span></label>
      <fieldset><legend className="text-sm font-medium">What may we show beside your review? <span className="font-normal text-mist">(optional)</span></legend>
        <label className={chk}><input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} className="h-5 w-5" />My name ({name})</label>
        <label className={chk}><input type="checkbox" checked={showProf} onChange={(e) => setShowProf(e.target.checked)} className="h-5 w-5" />My profession ({profession})</label>
        {hasSite && <label className={chk}><input type="checkbox" checked={showSite} onChange={(e) => setShowSite(e.target.checked)} className="h-5 w-5" />A link to my published website</label>}
        <p className="text-xs text-mist">If you show nothing, your review appears as “My Corner member”.</p></fieldset>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{msg.t}</p>}
      <div className="flex flex-wrap gap-3"><button className="btn" disabled={busy}>{busy ? "Saving" : existing ? "Update review" : "Submit review"}</button>{existing && <button type="button" className="btn-ghost" onClick={remove} disabled={busy}>Delete review</button>}</div>
    </form>
  );
}
