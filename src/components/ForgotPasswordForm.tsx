"use client";
import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isLocalHost, isPreviewHost, siteUrl } from "@/lib/site-url";

/** The address the reset link must return to: the canonical site in production, the current address on localhost and Vercel previews. */
function recoveryRedirect() {
  const here = window.location;
  const base = isLocalHost(here.host) || isPreviewHost(here.host) ? here.origin : siteUrl().origin;
  return `${base}/api/auth/recovery`;
}

export default function ForgotPasswordForm({ invalidLink = false }: { invalidLink?: boolean }) {
  const [email, setEmail] = useState(""); const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false); const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const v = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { setErr("Enter a valid email address."); return; }
    setBusy(true);
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(v, { redirectTo: recoveryRedirect() });
      // Supabase answers the same way for registered and unregistered addresses. Only throttling is surfaced, and it says nothing about the address.
      if (error && (error.status === 429 || /rate limit|too many/i.test(error.message))) setErr("Too many requests. Please wait a few minutes and try again.");
      else setSent(true);
    } catch { setErr("Something went wrong. Check your connection and try again."); }
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-5 py-10">
      <div className="glass-solid w-full p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-ink">Reset your password</h1>
        {invalidLink && !sent && <p role="alert" className="mt-4 rounded-2xl border border-red-300/60 bg-red-50/80 px-4 py-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">That reset link is invalid or has expired. Enter your email to get a new one.</p>}
        {sent ? (
          <div className="mt-4" role="status">
            <p className="text-sm text-ink">If an account exists for <strong>{email.trim()}</strong>, we have sent a link to reset your password. It may take a minute to arrive, so check your spam folder too.</p>
            <p className="mt-3 text-sm text-mist">Open the link in the same browser you used here. The link expires after a short time.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
            <p className="text-sm text-mist">Enter the email you signed up with and we will send you a link to choose a new password.</p>
            <div>
              <label htmlFor="fp-email" className="mb-1.5 block text-sm font-medium text-ink">Email</label>
              <input id="fp-email" type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" placeholder="you@example.com" />
            </div>
            {err && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{err}</p>}
            <button type="submit" disabled={busy} className="btn w-full">{busy ? "Sending…" : "Send reset link"}</button>
          </form>
        )}
        <p className="mt-6 text-center text-sm text-mist"><Link href="/login" className="font-medium text-ink underline underline-offset-4">Back to sign in</Link></p>
      </div>
    </main>
  );
}
