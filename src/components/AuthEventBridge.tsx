"use client";
import { useEffect, useRef } from "react";
import { AUTH_EVENT_COOKIE, track } from "@/lib/analytics";

/** Google sign-in leaves the site and returns through /api/auth/callback, so the browser cannot know the result. The callback, after it has really
 *  created the session, leaves a short-lived marker cookie ("sign_up.google" or "login.google"). This reports it once and removes the cookie. */
export default function AuthEventBridge() {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return; done.current = true;
    const m = document.cookie.split("; ").find((c) => c.startsWith(`${AUTH_EVENT_COOKIE}=`));
    if (!m) return;
    document.cookie = `${AUTH_EVENT_COOKIE}=; path=/; max-age=0; samesite=lax`;
    const v = decodeURIComponent(m.slice(AUTH_EVENT_COOKIE.length + 1));
    if (v === "sign_up.google") track("sign_up", { method: "google" });
    else if (v === "login.google") track("login", { method: "google" });
  }, []);
  return null;
}
