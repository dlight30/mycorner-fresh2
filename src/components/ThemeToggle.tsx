"use client";
import { useEffect, useState } from "react";
const KEY = "mc-theme";
const read = () => { try { const t = localStorage.getItem(KEY); return t === "dark" || t === "light" ? t : null; } catch { return null; } };
const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
function apply(dark: boolean) { const r = document.documentElement; r.classList.toggle("dark", dark); r.style.colorScheme = dark ? "dark" : "light"; }
/** Saved choice wins; otherwise the device setting. The matching inline script in the root layout applies it before first paint. */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const sync = () => { const t = read(); const d = t ? t === "dark" : systemDark(); apply(d); setDark(d); };
    sync();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onStore = (e: StorageEvent) => { if (e.key === KEY || e.key === null) sync(); };
    mq.addEventListener("change", sync); window.addEventListener("storage", onStore);
    return () => { mq.removeEventListener("change", sync); window.removeEventListener("storage", onStore); };
  }, []);
  function toggle() { const d = !document.documentElement.classList.contains("dark"); apply(d); setDark(d); try { localStorage.setItem(KEY, d ? "dark" : "light"); } catch { /* private mode: still works for this page view */ } }
  // Both icons are always rendered and switched by CSS, so the right one shows from first paint with no hydration mismatch.
  return (
    <button type="button" onClick={toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={`btn-ghost !h-10 !w-10 shrink-0 !p-0 ${className}`}>
      <svg className="h-[18px] w-[18px] dark:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
      <svg className="hidden h-[18px] w-[18px] dark:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
    </button>
  );
}
