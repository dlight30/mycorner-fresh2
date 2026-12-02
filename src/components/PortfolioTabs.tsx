"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const tabs = [["/hq/portfolio", "Overview"], ["/hq/portfolio/profile", "Profile"], ["/hq/portfolio/projects", "Projects"], ["/hq/portfolio/templates", "Template"], ["/hq/portfolio/enquiries", "Enquiries"]];
export default function PortfolioTabs() {
  const p = usePathname();
  const active = (h: string) => (h === "/hq/portfolio" ? p === h : p.startsWith(h));
  return (
    <nav className="hq-tabs flex gap-6 overflow-x-auto border-b border-ink/10 sm:gap-8" aria-label="Portfolio">
      {tabs.map(([h, l]) => (<Link key={h} href={h} aria-current={active(h) ? "page" : undefined} className={`relative whitespace-nowrap py-3 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-steel ${active(h) ? "text-ink" : "text-mist hover:text-ink"}`}>{l}{active(h) && <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-ink" />}</Link>))}
    </nav>
  );
}
