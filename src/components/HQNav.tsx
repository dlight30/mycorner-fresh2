"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LogoGlyph } from "@/components/Logo";
import type { Kind } from "@/lib/profile";

/** Inline icons (same 24px / 2px-stroke style as ThemeToggle), so the dashboard needs no icon dependency. All icons share one 18px box. */
const Svg = ({ children }: { children: ReactNode }) => (
  <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);
const ICON: Record<string, ReactNode> = {
  overview: <Svg><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" /></Svg>,
  // The real My Corner logo mark, in the same 18px box as the other icons (nudged so the bracket looks centred).
  workspace: <span className="grid h-[18px] w-[18px] place-items-center"><LogoGlyph className="h-[14px] w-[14px] translate-x-[2px] translate-y-[2px]" /></span>,
  settings: <Svg><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></Svg>,
};

/** Three main items only. Billing lives inside Settings, so /hq/billing/* keeps Settings highlighted. Portfolio and Business share one item; the
 *  Portfolio / Business switch (ExperienceSwitch) still decides which side it opens. */
export default function HQNav({ mobile = false, portfolio = false, business = false, active = "portfolio" }: { mobile?: boolean; portfolio?: boolean; business?: boolean; active?: Kind }) {
  const path = usePathname();
  // Open the side the user is on; if the stored side is not activated, fall back to the one that is.
  const side: Kind = active === "business" ? (business ? "business" : "portfolio") : portfolio ? "portfolio" : "business";
  const items = [
    { href: "/hq", label: "Overview", icon: "overview", on: path === "/hq" },
    { href: `/hq/${side}`, label: "Portfolio & Business", icon: "workspace", on: path.startsWith("/hq/portfolio") || path.startsWith("/hq/business") },
    { href: "/hq/settings", label: "Settings", icon: "settings", on: path.startsWith("/hq/settings") || path.startsWith("/hq/billing") },
  ];
  const ring = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-steel";
  return (
    <nav className={mobile ? "flex w-full items-start gap-1" : "flex flex-col gap-1"} aria-label="Corner HQ">
      {items.map((i) => mobile ? (
        // Phone: icon over label, three equal columns, no scrolling. The active item gets a filled icon pill, so it reads at a glance without relying on colour alone.
        <Link key={i.href} href={i.href} aria-current={i.on ? "page" : undefined}
          className={`flex min-h-[52px] min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-1 text-center text-[11px] leading-[1.15] transition ${ring} ${i.on ? "font-semibold text-ink" : "font-medium text-mist"}`}>
          <span className={`grid h-7 w-12 shrink-0 place-items-center rounded-full transition ${i.on ? "bg-ink text-white shadow-glass" : ""}`}>{ICON[i.icon]}</span>
          <span className="block max-w-full">{i.label}</span>
        </Link>
      ) : (
        // Desktop: icon tile + label. Active = raised white row with a filled tile and an accent bar.
        <Link key={i.href} href={i.href} aria-current={i.on ? "page" : undefined}
          className={`group relative flex min-w-0 items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-medium transition ${ring} ${i.on ? "bg-white text-ink shadow-glass" : "text-mist hover:bg-white/60 hover:text-ink"}`}>
          {i.on && <span aria-hidden className="absolute -left-1 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-steel" />}
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition ${i.on ? "bg-ink text-white" : "bg-white/60 text-steel group-hover:bg-white/90"}`}>{ICON[i.icon]}</span>
          <span className="min-w-0 leading-tight">{i.label}</span>
        </Link>
      ))}
    </nav>
  );
}
