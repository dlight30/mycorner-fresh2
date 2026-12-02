import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Kind } from "@/lib/profile";

/** Shared building blocks for the Corner HQ pages: one type scale, one preview, one stat and one empty-state style, so every dashboard page reads as the same product.
 *  Server-safe (no hooks). Motion lives in globals.css under .hq and respects prefers-reduced-motion. */

/** Staggered entrance: <section className="hq-rise" style={rise(2)}>. */
export const rise = (n = 0): CSSProperties => ({ ["--d" as string]: `${n * 80}ms` });

export function PageHead({ eyebrow, title, lede }: { eyebrow: string; title: ReactNode; lede?: ReactNode }) {
  return (
    <header className="hq-rise">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="display mt-3 break-words text-[clamp(2.25rem,6vw,4rem)]">{title}</h1>
      {lede && <p className="mt-4 max-w-xl text-base text-mist sm:text-lg">{lede}</p>}
    </header>
  );
}

/** A dot plus a word, so state never depends on colour alone. null = not set up yet. */
export function Status({ published }: { published: boolean | null }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium">
      <span aria-hidden className={`h-2 w-2 rounded-full ${published ? "bg-emerald-500" : "bg-mist/50"}`} />
      {published === null ? "Not set up" : published ? "Published" : "Draft"}
    </span>
  );
}

export function Meter({ used, limit }: { used: number; limit: number }) {
  const pct = limit ? Math.min(100, (used / limit) * 100) : 100;
  return (
    <div className="mt-4 h-1 overflow-hidden rounded-full bg-ink/10" role="presentation">
      <div className="hq-grow h-full rounded-full bg-steel" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** A big serif number with a label. Not a card: it sits on hairlines, and becomes a link when `href` is given. */
export function Stat({ label, value, of, note, href, cta = "View all", children }: { label: string; value: ReactNode; of?: ReactNode; note?: ReactNode; href?: string; cta?: string; children?: ReactNode }) {
  const body = (
    <>
      <p className="text-sm text-mist">{label}</p>
      <p className="display num mt-2 text-5xl">{value}{of != null && <span className="text-2xl text-mist"> / {of}</span>}</p>
      {children}
      {note && <p className="mt-3 text-sm text-mist">{note}</p>}
      {href && <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-steel">{cta}<span className="hq-arrow" aria-hidden>→</span></span>}
    </>
  );
  return href
    ? <Link href={href} className="hq-link block p-6 transition hover:bg-white/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-steel sm:p-7">{body}</Link>
    : <div className="p-6 sm:p-7">{body}</div>;
}

const Bar = ({ w, tone = "bg-ink/15" }: { w: string; tone?: string }) => <i aria-hidden className={`block h-1.5 rounded-full ${tone} ${w}`} />;

/** A browser-framed sketch of the person's site, set in their own name. `ghost` draws the empty outline for a site that does not exist yet.
 *  With `href` the whole frame is a link (and lifts on hover). */
export function SitePreview({ kind, name, tagline, address, ghost = false, href, external = false, label }: { kind: Kind; name?: string; tagline?: string; address: string; ghost?: boolean; href?: string; external?: boolean; label?: string }) {
  const tile = (tone: string, extra = "") => <i aria-hidden className={`hq-tile block rounded-lg ${ghost ? "border border-dashed border-ink/20" : tone} ${extra}`} />;
  const frame = (
    <div className={`hq-frame overflow-hidden rounded-[22px] border ${ghost ? "border-dashed border-ink/25" : "border-ink/10 bg-white/70 shadow-glass"}`}>
      <div className="flex items-center gap-2 border-b border-ink/10 px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-ink/15" />)}</span>
        <span className="ml-2 min-w-0 flex-1 truncate rounded-full bg-ink/[.06] px-3 py-1 text-[11px] text-mist">{address}</span>
      </div>
      <div className="p-5 sm:p-7">
        <p className="eyebrow !text-[10px]">{kind === "business" ? "Business" : "Portfolio"}</p>
        {ghost || !name
          ? <div className="mt-3 space-y-2"><Bar w="w-2/5" tone="bg-ink/20" /><Bar w="w-1/4" /></div>
          : <p className="display mt-2 break-words text-2xl sm:text-4xl">{name}</p>}
        {!ghost && tagline && <p className="mt-1 text-xs text-mist sm:text-sm">{tagline}</p>}
        {kind === "portfolio"
          ? <div className="mt-6 grid h-36 grid-cols-3 grid-rows-2 gap-2 sm:h-44">{tile("bg-steel/25", "col-span-2 row-span-2")}{tile("bg-steel/[.12]")}{tile("bg-steel/[.18]")}</div>
          : <div className="mt-6 grid grid-cols-3 gap-2.5">{[["bg-steel/25", "w-2/3"], ["bg-steel/[.12]", "w-1/2"], ["bg-steel/[.18]", "w-3/4"]].map(([t, w], i) => (
              <div key={i} className="space-y-2">{tile(t, "h-20 sm:h-28")}<Bar w="w-5/6" />{ghost ? <Bar w={w} /> : <Bar w={w} tone="bg-steel/40" />}</div>))}</div>}
      </div>
    </div>
  );
  if (!href) return frame;
  const cls = "group block rounded-[22px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-steel";
  return external
    ? <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={cls}>{frame}</a>
    : <Link href={href} aria-label={label} className={cls}>{frame}</Link>;
}

/** Professional empty state: the outline of the thing that will exist, a short headline, one clear action. */
export function EmptyState({ kind, eyebrow, title, body, action, address = "your-address" }: { kind: Kind; eyebrow: string; title: string; body: string; action: ReactNode; address?: string }) {
  return (
    <section className="hq-rise grid items-center gap-8 xl:grid-cols-12 xl:gap-12">
      <div className="xl:order-2 xl:col-span-7"><SitePreview kind={kind} ghost address={address} /></div>
      <div className="xl:col-span-5">
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="display mt-3 text-3xl sm:text-4xl">{title}</h2>
        <p className="mt-3 max-w-md text-mist">{body}</p>
        <div className="mt-6">{action}</div>
      </div>
    </section>
  );
}
