"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, USERNAME_RE } from "@/lib/profile";
import { track } from "@/lib/analytics";

type T = "portfolio" | "business";
export default function OnboardingForm({ defaultName = "" }: { defaultName?: string }) {
  const router = useRouter();
  const [type, setType] = useState<T | null>(null);
  const [name, setName] = useState(defaultName);
  const [username, setUsername] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const u = username.trim().toLowerCase();
    if (!type) return setError("Choose Portfolio or Business.");
    if (name.trim().length < 2) return setError("Enter your full name.");
    if (!USERNAME_RE.test(u)) return setError("Username must be 3 to 20 characters: lowercase letters, numbers or underscores.");
    if (category.trim().length < 2) return setError("Enter your profession or business category.");
    setBusy(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }
    const { data: taken } = await supabase.from("profiles").select("id").or(`username.eq.${u},second_username.eq.${u}`).maybeSingle();
    if (taken) { setBusy(false); return setError("That username is taken. Try another."); }
    const { error } = await supabase.from("profiles").insert({ user_id: user.id, full_name: name.trim(), username: u, account_type: type, category: category.trim() });
    if (error) {
      setBusy(false);
      if (error.code === "23505") return setError("That username is taken. Try another.");
      if (error.code === "23514") return setError("That username is reserved or a value is invalid. Try a different username.");
      return setError(error.message);
    }
    track("select_business_or_portfolio", { account_type: type, selection_context: "onboarding" }); // the profile row was saved
    router.push("/hq"); router.refresh();
  }

  const opt = (t: T, title: string, text: string) => (
    <button type="button" onClick={() => { setType(t); setCategory(""); }} aria-pressed={type === t}
      className={`rounded-3xl border p-5 text-left transition ${type === t ? "border-steel bg-white shadow-glass ring-2 ring-steel/30" : "border-white/80 bg-white/50 hover:bg-white/80"}`}>
      <span className="block font-semibold">{title}</span><span className="mt-1 block text-sm text-mist">{text}</span>
    </button>
  );

  return (
    <form onSubmit={submit} className="glass-solid space-y-5 p-6 sm:p-8" noValidate>
      <div><h1 className="text-2xl font-semibold tracking-tight">Set up your corner</h1>
        <p className="mt-1 text-sm text-mist">Four quick details. You can build the page itself later.</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        {opt("portfolio", "Portfolio", "Show your work as a creative or professional.")}
        {opt("business", "Business", "Present your brand, shop or service.")}
      </div>
      <label className="block text-sm font-medium">Full name
        <input className="field mt-1.5" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
      <label className="block text-sm font-medium">Username
        <input className="field mt-1.5" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} autoCapitalize="none" placeholder="yourname" />
        <span className="mt-1 block text-xs text-mist">This will become your public page address.</span></label>
      <label className="block text-sm font-medium">{type === "business" ? "Business category" : "Profession"}
        <input className="field mt-1.5" list="cats" value={category} onChange={(e) => setCategory(e.target.value)} placeholder={type === "business" ? "e.g. Food vendor" : "e.g. Photographer"} />
        <datalist id="cats">{(type ? CATEGORIES[type] : []).map((c) => <option key={c} value={c} />)}</datalist></label>
      {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "Saving" : "Continue to Corner HQ"}</button>
    </form>
  );
}
