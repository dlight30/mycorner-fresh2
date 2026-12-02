"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const MIN = 8;
function PasswordField({ id, label, value, onChange, autoFocus = false }: { id: string; label: string; value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      <div className="relative">
        <input id={id} type={show ? "text" : "password"} autoComplete="new-password" autoFocus={autoFocus} required value={value} onChange={(e) => onChange(e.target.value)} className="field pr-16" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show} aria-label={`${show ? "Hide" : "Show"} ${label.toLowerCase()}`} className="absolute inset-y-0 right-0 px-4 text-xs font-medium text-mist hover:text-ink">{show ? "Hide" : "Show"}</button>
      </div>
    </div>
  );
}

export default function ResetPasswordForm() {
  const router = useRouter();
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (pw.length < MIN) { setErr(`Use at least ${MIN} characters.`); return; }
    if (pw !== pw2) { setErr("The two passwords do not match."); return; }
    setBusy(true);
    const sb = createClient();
    try {
      const { error } = await sb.auth.updateUser({ password: pw });
      if (error) {
        setErr(/session|jwt|expired|not authenticated|missing/i.test(error.message) ? "Your reset link has expired. Request a new one." : /same|different/i.test(error.message) ? "Choose a password you have not used before." : error.message || "We could not save your password. Try again.");
        setBusy(false); return;
      }
      await fetch("/api/auth/recovery", { method: "DELETE" }).catch(() => {});
      await sb.auth.signOut().catch(() => {});
      setDone(true);
      setTimeout(() => router.replace(`/login?notice=${encodeURIComponent("Your password has been changed. Sign in with your new password.")}`), 1800);
    } catch { setErr("Something went wrong. Check your connection and try again."); }
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-5 py-10">
      <div className="glass-solid w-full p-6 sm:p-8">
        <h1 className="text-2xl font-semibold text-ink">Choose a new password</h1>
        {done ? (
          <div className="mt-4" role="status">
            <p className="text-sm text-ink">Your password has been changed. Taking you to sign in…</p>
            <Link href="/login?notice=Your%20password%20has%20been%20changed.%20Sign%20in%20with%20your%20new%20password." className="btn mt-5 w-full">Sign in</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
            <p className="text-sm text-mist">Use at least {MIN} characters.</p>
            <PasswordField id="rp-new" label="New password" value={pw} onChange={setPw} autoFocus />
            <PasswordField id="rp-confirm" label="Confirm new password" value={pw2} onChange={setPw2} />
            {err && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{err} {/expired/i.test(err) && <Link href="/forgot-password" className="font-medium underline underline-offset-4">Get a new link</Link>}</p>}
            <button type="submit" disabled={busy} className="btn w-full">{busy ? "Saving…" : "Save New Password"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
