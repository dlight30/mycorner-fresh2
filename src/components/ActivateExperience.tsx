"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, KIND_LABEL, USERNAME_RE, type Kind } from "@/lib/profile";
import { track } from "@/lib/analytics";

/** Adds the second experience to the existing account. No new sign-up: the account, its first page and its plan are untouched. */
export default function ActivateExperience({ kind, firstUsername }: { kind: Kind; firstUsername: string }) {
  const router = useRouter(); const [username, setUsername] = useState(""); const [category, setCategory] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); const u = username.trim().toLowerCase();
    if (!USERNAME_RE.test(u)) return setErr("Username must be 3 to 20 characters: lowercase letters, numbers or underscores.");
    if (u === firstUsername.toLowerCase()) return setErr(`@${firstUsername} is already your other page. Each page needs its own address.`);
    if (category.trim().length < 2) return setErr(kind === "business" ? "Enter your business category." : "Enter your profession.");
    setBusy(true);
    const { error } = await createClient().rpc("activate_experience", { p_kind: kind, p_username: u, p_category: category.trim() });
    setBusy(false);
    if (error) return setErr(error.message.replace(/^EXPERIENCE: /, ""));
    track("select_business_or_portfolio", { account_type: kind, selection_context: "add_experience" }); // the second page type was activated
    router.push(`/hq/${kind}`); router.refresh();
  }
  const word = kind === "business" ? "business" : "portfolio";
  return (
    <form onSubmit={submit} className="glass-solid max-w-xl space-y-5 p-6 sm:p-8" noValidate>
      <div><h1 className="text-2xl font-semibold tracking-tight">Add your {KIND_LABEL[kind]}</h1>
        <p className="mt-1 text-sm text-mist">Use the same account for a {word} as well. Your other page, its content and its plan stay exactly as they are, and each side has its own plan.</p></div>
      <label className="block text-sm font-medium">{KIND_LABEL[kind]} address
        <input className="field mt-1.5" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} autoCapitalize="none" placeholder={kind === "business" ? "yourbrand" : "yourname"} />
        <span className="mt-1 block text-xs text-mist">Public address of this page. It must be different from @{firstUsername}.</span></label>
      <label className="block text-sm font-medium">{kind === "business" ? "Business category" : "Profession"}
        <input className="field mt-1.5" list="cats2" value={category} onChange={(e) => setCategory(e.target.value)} placeholder={kind === "business" ? "e.g. Food vendor" : "e.g. Photographer"} />
        <datalist id="cats2">{CATEGORIES[kind].map((c) => <option key={c} value={c} />)}</datalist></label>
      {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "Adding" : `Add ${KIND_LABEL[kind]}`}</button>
    </form>
  );
}
