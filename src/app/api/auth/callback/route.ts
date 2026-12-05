import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import type { EmailOtpType } from "@supabase/supabase-js";
import { requestOrigin } from "@/lib/origin";
import { safeNext } from "@/lib/redirect";
import { createClient } from "@/lib/supabase/server";
import { AUTH_EVENT_COOKIE } from "@/lib/analytics";

/** Where Google sign-in and email-confirmation links land. Turns the link's code into a session, then sends the person on:
 *  new people to onboarding, people who already have a profile to their dashboard (or the page they were heading to).
 *  Only same-site paths are ever followed.
 *
 *  The URL registered with Supabase is exactly `/api/auth/callback`, with no query string, so one allow-list entry per domain is enough.
 *  The page the person was heading to is read from the `mc_next` cookie set by the sign-in form. A `?next=` query is still honoured so
 *  confirmation emails sent before this change keep working. */
export async function GET(req: Request) {
  const url = new URL(req.url); const origin = requestOrigin(req);
  const next = safeNext(url.searchParams.get("next")) ?? safeNext(decode(cookies().get("mc_next")?.value));
  const code = url.searchParams.get("code"); const tokenHash = url.searchParams.get("token_hash"); const type = url.searchParams.get("type") as EmailOtpType | null;
  const go = (path: string) => { const res = NextResponse.redirect(`${origin}${path}`); res.cookies.set("mc_next", "", { path: "/", maxAge: 0 }); return res; };
  const sb = createClient();
  let ok = false;
  if (url.searchParams.get("error")) ok = false;
  else if (code) ok = !(await sb.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await sb.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  if (!ok) {
    // Typical cause: the link was opened in a different browser than the one that signed up, or it was already used. The email may still be confirmed.
    return go(`/login?notice=${encodeURIComponent("We could not complete that sign-in or link. If you already confirmed your email, sign in below. Otherwise request a new confirmation email.")}`);
  }
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return go("/login");
  const { data: profile } = await sb.from("profiles").select("id").eq("user_id", user.id).maybeSingle();
  const res = go(profile ? (next ?? "/hq") : "/onboarding");
  /* Analytics only: after a real Google sign-in, leave a 2-minute marker ("sign_up.google" for an account created in this sign-in, otherwise "login.google") that the browser reports once.
   * It holds no personal data and changes nothing about who is signed in or where they go. */
  if (user.app_metadata?.provider === "google") {
    const fresh = !!user.last_sign_in_at && Math.abs(new Date(user.last_sign_in_at).getTime() - new Date(user.created_at).getTime()) < 60_000;
    res.cookies.set(AUTH_EVENT_COOKIE, fresh ? "sign_up.google" : "login.google", { path: "/", maxAge: 120, sameSite: "lax", secure: origin.startsWith("https:") });
  }
  return res;
}
function decode(v: string | undefined) { try { return v ? decodeURIComponent(v) : null; } catch { return null; } }
