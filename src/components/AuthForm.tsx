"use client";
import ThemeToggle from "@/components/ThemeToggle";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { track } from "@/lib/analytics";
import Logo from "./Logo";

export default function AuthForm({ mode, next = null, notice: initialNotice = "" }: { mode: "login" | "signup"; next?: string | null; notice?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(initialNotice);
  const [pending, setPending] = useState(false); // an unconfirmed email: offer to resend the confirmation link
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";
  /** The address Supabase returns people to. It must be EXACTLY this URL, with no query string: Supabase matches the whole redirect URL against the
   *  "Redirect URLs" allow-list and, when it does not match, silently falls back to the Site URL, which is the homepage. Where the person was heading
   *  travels in a short-lived cookie instead (see rememberNext and the callback route). */
  const callback = () => `${window.location.origin}/api/auth/callback`;
  const rememberNext = (to: string | null) => { document.cookie = `mc_next=${to ? encodeURIComponent(to) : ""}; path=/; max-age=${to ? 600 : 0}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`; };
  async function google() {
    setError(""); setNotice(""); setBusy(true);
    // Supabase sends the person to Google and back to our callback, which decides: no profile yet -> onboarding, otherwise -> dashboard (or the page they were heading to).
    rememberNext(next);
    const { error } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback() } });
    if (error) { setBusy(false); setError("Google sign-in could not be started. Please try again or use your email."); }
  }
  async function resend() {
    setError(""); setBusy(true);
    const { error } = await createClient().auth.resend({ type: "signup", email, options: { emailRedirectTo: callback() } });
    setBusy(false);
    error ? setError(error.message) : setNotice(`A new confirmation link is on its way to ${email}.`);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setNotice("");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address.");
    if (signup && password.length < 8) return setError("Use a password of at least 8 characters.");
    if (!password) return setError("Enter your password.");
    setBusy(true);
    const supabase = createClient();
    if (signup) {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: callback() } });
      setBusy(false);
      if (error) return setError(error.message);
      if (data.user && data.user.identities?.length === 0) return setError("An account with this email already exists. Sign in instead.");
      track("sign_up", { method: "email" }); // the account now exists (it may still need its email confirmed)
      if (data.session) { router.push("/onboarding"); router.refresh(); }
      else { setPending(true); setNotice(`We sent a confirmation link to ${email}. Open it to verify your email and you will continue straight to setting up your page. Check your spam folder if it does not arrive.`); }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) {
        if (error.code === "email_not_confirmed" || /not confirmed/i.test(error.message)) { setPending(true); return setError("Your email is not confirmed yet. Open the link we sent you, or send a new one below."); }
        return setError(error.message === "Invalid login credentials" ? "Email or password is incorrect." : error.message);
      }
      track("login", { method: "email" });
      router.push(next ?? "/hq"); router.refresh(); // /hq sends anyone without a profile on to onboarding
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="relative mb-8 flex justify-center"><Logo /><ThemeToggle className="absolute right-0 top-1/2 -translate-y-1/2" /></div>
      <form onSubmit={submit} className="glass-solid space-y-4 p-8" noValidate>
        <h1 className="text-2xl font-semibold tracking-tight">{signup ? "Create your account" : "Welcome back"}</h1>
        <p className="text-sm text-mist">{signup ? "Start with your email. You will set up your page next." : "Sign in to open Corner HQ."}</p>
        <button type="button" onClick={google} disabled={busy} className="btn-ghost flex min-h-[44px] w-full items-center justify-center gap-3">
          <svg aria-hidden width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.8 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
          Continue with Google</button>
        <div className="flex items-center gap-3 text-xs text-mist" aria-hidden><span className="h-px flex-1 bg-steel/20" />or with email<span className="h-px flex-1 bg-steel/20" /></div>
        <label className="block text-sm font-medium">Email
          <input className="field mt-1.5" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </label>
        <label className="block text-sm font-medium">Password
          <input className="field mt-1.5" type="password" autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={signup ? "At least 8 characters" : "Your password"} />
        </label>
        {!signup && <div className="-mt-1 text-right"><Link href="/forgot-password" className="inline-block py-1 text-sm font-medium text-steel underline underline-offset-4">Forgot password?</Link></div>}
        {error && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Please wait" : signup ? "Create account" : "Sign in"}</button>
        {pending && /^\S+@\S+\.\S+$/.test(email) && <button type="button" className="btn-ghost w-full" disabled={busy} onClick={resend}>Resend confirmation email</button>}
        <p className="text-center text-sm text-mist">
          {signup ? "Already have an account? " : "New here? "}
          <Link className="font-medium text-steel underline" href={signup ? "/login" : "/signup"}>{signup ? "Sign in" : "Create an account"}</Link>
        </p>
      </form>
    </main>
  );
}
