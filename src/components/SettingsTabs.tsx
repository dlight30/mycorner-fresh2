"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Sections inside Settings. Billing keeps its original /hq/billing URLs (payment returns, upgrade links), it is just presented as part of Settings. */
const tabs = [["/hq/settings", "Account"], ["/hq/billing", "Billing"]] as const;
export default function SettingsTabs() {
  const p = usePathname();
  const on = (h: string) => (h === "/hq/billing" ? p.startsWith("/hq/billing") : p === h || p.startsWith(`${h}/`));
  return (
    <nav className="hq-tabs flex gap-6 overflow-x-auto border-b border-ink/10 sm:gap-8" aria-label="Settings sections">
      {tabs.map(([h, l]) => (<Link key={h} href={h} aria-current={on(h) ? "page" : undefined} className={`relative whitespace-nowrap py-3 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-steel ${on(h) ? "text-ink" : "text-mist hover:text-ink"}`}>{l}{on(h) && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-ink" />}</Link>))}
    </nav>
  );
}
