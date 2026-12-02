import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { requestOrigin } from "@/lib/origin";
import { createClient } from "@/lib/supabase/server";

/** Where password-reset emails land. Kept separate from /api/auth/callback so Google sign-in and email confirmation are untouched.
 *  Register this exact URL (no query string) in Supabase > Authentication > URL Configuration > Redirect URLs, once per domain.
 *
 *  A valid link becomes a session, plus a short-lived httpOnly `mc_recovery` cookie. The reset page requires BOTH, so an ordinary
 *  signed-in person cannot open the reset form without having come through a real recovery email. Any failure (expired, used, wrong
 *  browser, error from Supabase) goes back to /forgot-password with a clear message and never reaches the form. */
const COOKIE = "mc_recovery";
const MAX_AGE = 15 * 60;

export async function GET(req: Request) {
  const url = new URL(req.url); const origin = requestOrigin(req);
  const fail = () => NextResponse.redirect(`${origin}/forgot-password?status=invalid`);
  const code = url.searchParams.get("code"); const tokenHash = url.searchParams.get("token_hash"); const type = url.searchParams.get("type") as EmailOtpType | null;
  if (url.searchParams.get("error") || url.searchParams.get("error_code")) return fail();
  const sb = createClient();
  let ok = false;
  try {
    if (code) ok = !(await sb.auth.exchangeCodeForSession(code)).error;
    else if (tokenHash && type === "recovery") ok = !(await sb.auth.verifyOtp({ type: "recovery", token_hash: tokenHash })).error;
  } catch { ok = false; }
  if (!ok) return fail();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return fail();
  const res = NextResponse.redirect(`${origin}/reset-password`);
  res.cookies.set(COOKIE, "1", { path: "/", httpOnly: true, sameSite: "lax", secure: origin.startsWith("https://"), maxAge: MAX_AGE });
  return res;
}

/** Called after the password is saved (or abandoned) to retire the recovery marker. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, "", { path: "/", httpOnly: true, maxAge: 0 });
  return res;
}
