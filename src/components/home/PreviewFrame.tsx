import type { ReactNode } from "react";
import { siteUrl } from "@/lib/site-url";

/** The site address without "www.", for display only. */
export const shortHost = () => siteUrl().host.replace(/^www\./, "");

/**
 * Shows a real, server-rendered page (a My Corner template) as a small, non-interactive preview.
 * The page is laid out at its true width (`w`), so it picks the same responsive layout a visitor would get, then scaled down with CSS.
 * `scaleClass` sets the --s scale per breakpoint (written out in full by the caller so Tailwind can see it), e.g. "[--s:.2] sm:[--s:.27]".
 * The preview is inert: no clicks, no focus, hidden from screen readers (the caption next to it describes it).
 */
export default function PreviewFrame({ w, h, scaleClass, chrome = "browser", url, children, className = "" }: {
  w: number; h: number; scaleClass: string; chrome?: "browser" | "phone"; url?: string; children: ReactNode; className?: string;
}) {
  const inert = { inert: "" } as Record<string, string>;
  const view = (
    <div className="relative overflow-hidden" style={{ height: `calc(${h}px * var(--s))`, background: "#fff" }}>
      <div data-home-preview aria-hidden {...inert} className="pointer-events-none absolute left-0 top-0 select-none overflow-hidden"
        style={{ width: w, height: h, transform: "scale(var(--s))", transformOrigin: "0 0", isolation: "isolate", background: "#fff", color: "#111" }}>
        {children}
      </div>
    </div>
  );
  if (chrome === "phone") {
    return (
      <div className={`${scaleClass} ${className}`} style={{ width: `calc(${w}px * var(--s) + 8px)` }}>
        <div className="overflow-hidden rounded-[1.5rem] p-[4px] shadow-glass ring-1 ring-black/10" style={{ background: "#0e1623" }}>
          <div className="overflow-hidden rounded-[1.2rem]">{view}</div>
        </div>
      </div>
    );
  }
  return (
    <div className={`${scaleClass} ${className}`} style={{ width: `calc(${w}px * var(--s))` }}>
      <div className="overflow-hidden rounded-xl border border-white/80 shadow-glass ring-1 ring-black/5 dark:border-white/10" style={{ background: "#fff" }}>
        <div className="flex items-center gap-1.5 px-2.5 py-1.5" style={{ background: "#eef2f7" }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#c8d1de" }} /><span className="h-1.5 w-1.5 rounded-full" style={{ background: "#c8d1de" }} /><span className="h-1.5 w-1.5 rounded-full" style={{ background: "#c8d1de" }} />
          <span className="ml-1.5 min-w-0 flex-1 truncate rounded-full px-2.5 py-0.5 text-[9px] leading-none" style={{ background: "#fff", color: "#5d6f86" }}>{url ?? `${shortHost()}/yourname`}</span>
        </div>
        {view}
      </div>
    </div>
  );
}
