"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Layout effects run before the browser paints, so the frame is measured and sized before anything is shown. */
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Dev = "desktop" | "tablet" | "mobile" | "small";
/** Real CSS-pixel widths of the page inside the frame. Each one is a true viewport width for the site, so it picks the same breakpoint a visitor on that device gets. */
const WIDTH: Record<Dev, number> = { desktop: 1280, tablet: 820, mobile: 390, small: 360 };
const LABEL: Record<Dev, string> = { desktop: "Desktop", tablet: "Tablet", mobile: "Mobile", small: "Small phone" };

/**
 * Template preview dialog shared by the Portfolio and Business pickers.
 *
 * The preview is a real <iframe>, so the site inside it responds to the iframe's own width. That is what makes the
 * "Mobile" view a genuine phone layout rather than a shrunken desktop page:
 *  - On a phone the dialog is full screen and the iframe is exactly the phone's width, so the template shows its mobile layout.
 *  - The Desktop / Tablet / Mobile / Small phone frames only appear from `sm` up, where there is room to show a different width.
 *  - Every size is a true viewport width (1280 / 820 / 390 / 360). If the dialog is narrower than the chosen width, the frame is scaled down to fit (display only, like browser dev tools), so the site still picks the right layout.
 *  - The customisation panel becomes a bottom sheet below `lg`, so the preview keeps the whole screen until you ask for it.
 *
 * Stability (why the preview does not shake):
 *  - The frame is measured before it is mounted, so the page inside loads once, at its final size, instead of loading at 100% and being resized a moment later.
 *  - The frame sits in an absolutely positioned box with explicit pixel sizes, and the area around it never scrolls. Nothing inside can change the size that is being measured, so there is no measure, scale, scrollbar, measure loop.
 *  - The scale is rounded down and the sizes are whole pixels, so fractional display scaling (125%, 150%) cannot push the frame a fraction of a pixel past its box.
 *  - Page scroll is locked before measuring, with the scrollbar width compensated, so opening the preview does not resize the dialog afterwards.
 */
export default function PreviewModal({ title, badge, src, frameKey, onClose, toolbar, action, side, footer }: {
  title: string; badge?: string; src: string; frameKey: string; onClose: () => void;
  toolbar?: ReactNode; action?: ReactNode; side?: ReactNode; footer?: ReactNode;
}) {
  const [dev, setDev] = useState<Dev>("desktop"); const [sheet, setSheet] = useState(false);
  // Declared before the measuring effect on purpose: effects run in order, so the page scrollbar is gone before the frame is measured.
  useIsoLayoutEffect(() => { const b = document.body; const o = b.style.overflow, pr = b.style.paddingRight; const sw = window.innerWidth - document.documentElement.clientWidth; b.style.overflow = "hidden"; if (sw > 0) b.style.paddingRight = `${sw}px`; return () => { b.style.overflow = o; b.style.paddingRight = pr; }; }, []);
  const framed = dev !== "desktop";
  // Dragging a colour or typing in the toolbar changes `src` many times a second, and every change is a full server render. Wait for a short pause before reloading the frame.
  const [liveSrc, setLiveSrc] = useState(src); const [liveKey, setLiveKey] = useState(frameKey);
  useEffect(() => { const t = setTimeout(() => { setLiveSrc(src); setLiveKey(frameKey); }, 350); return () => clearTimeout(t); }, [src, frameKey]);
  // The area the frame lives in. It is measured once before paint, then on resize. Every size is laid out at its true width; if the dialog is narrower than that, the frame is scaled down to fit (display only).
  const box = useRef<HTMLDivElement>(null); const [area, setArea] = useState<{ w: number; h: number; phone: boolean } | null>(null);
  useIsoLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const read = () => { const w = el.clientWidth, h = el.clientHeight, phone = matchMedia("(max-width: 639px)").matches; setArea((a) => (a && a.w === w && a.h === h && a.phone === phone ? a : { w, h, phone })); };
    read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect();
  }, []);
  // Below `sm` the dialog is full screen and the frame is simply the device width, so nothing is forced wider than the screen.
  const phone = !!area?.phone; const pad = framed && !phone ? 16 : 0;
  const availW = area ? Math.max(0, area.w - pad * 2) : 0; const availH = area ? Math.max(0, area.h - pad * 2) : 0;
  // Rounded down to 3 places so the scaled frame can never be a fraction of a pixel wider than the space it sits in.
  const scale = phone || availW === 0 ? 1 : Math.min(1, Math.floor((availW / WIDTH[dev]) * 1000) / 1000);
  const shownW = phone ? availW : Math.floor(WIDTH[dev] * scale);       // the width a visitor sees on screen
  const frameW = phone ? availW : WIDTH[dev];                            // the true viewport width the page inside is laid out at
  const frameH = scale < 1 ? Math.ceil(availH / scale) : availH;         // tall enough that, once scaled, it fills the area exactly
  return (
    <div className="fixed inset-0 z-50 bg-black/60 sm:flex sm:items-center sm:justify-center sm:p-6" role="dialog" aria-modal="true" aria-label={`${title} preview`} onClick={onClose}>
      <div className="glass-solid relative flex h-full w-full flex-col overflow-hidden p-3 max-sm:!rounded-none max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:pt-[max(0.75rem,env(safe-area-inset-top))] sm:max-h-[940px] sm:max-w-7xl sm:!rounded-3xl sm:p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 pb-2">
          <p className="min-w-0 flex-1 truncate font-semibold">{title}{badge && <span className="ml-2 rounded-full bg-steel/10 px-2 py-0.5 text-xs font-normal text-steel">{badge}</span>}</p>
          <button className="btn-ghost shrink-0 !px-4 !py-2" onClick={onClose} autoFocus>Close</button>
        </div>
        <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:shrink-0">
          {toolbar}
          <div className="hidden rounded-full border border-white/80 p-1 sm:flex" role="group" aria-label="Preview size">
            {(["desktop", "tablet", "mobile", "small"] as Dev[]).map((d) => <button key={d} aria-pressed={dev === d} onClick={() => setDev(d)} title={`${WIDTH[d]}px wide`} className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${dev === d ? "bg-ink text-white" : "text-mist"}`}>{LABEL[d]}</button>)}
          </div>
          <a className="btn-ghost hidden !px-4 !py-2 sm:inline-flex" href={src} target="_blank" rel="noopener noreferrer">Open full screen</a>
          <span className="ml-auto hidden sm:block">{action}</span>
        </div>
        <div className="relative flex min-h-0 flex-1 gap-3 max-sm:-mx-3">
          <div ref={box} className="relative min-w-0 flex-1 overflow-hidden rounded-2xl bg-steel/10">
            {area && area.w > 0 && (
              <div className={`absolute isolate overflow-hidden bg-white ${framed ? "rounded-2xl shadow-glass ring-1 ring-black/10" : "rounded-2xl"}`} style={{ top: pad, left: Math.floor((area.w - shownW) / 2), width: shownW, height: availH }}>
                <iframe key={liveKey} title={`${title} preview (${LABEL[dev]}, ${WIDTH[dev]}px)`} src={liveSrc} className="block border-0 bg-white"
                  style={{ width: frameW, height: frameH, maxWidth: "none", transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: "top left" }} />
              </div>)}
          </div>
          {side && <aside id="preview-side" aria-label="Customise" className={`min-h-0 overflow-y-auto rounded-2xl border border-white/80 p-4 text-sm lg:block lg:w-[300px] lg:shrink-0 ${sheet ? "max-lg:absolute max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-10 max-lg:max-h-[65%] max-lg:bg-white/90 max-lg:shadow-glass max-lg:backdrop-blur-xl" : "max-lg:hidden"}`}>{side}</aside>}
        </div>
        {footer && <div className="hidden pt-2 sm:block">{footer}</div>}
        <div className="flex items-stretch gap-2 pt-3 sm:hidden">
          {side && <button className="btn-ghost shrink-0 !px-4 !py-2.5" aria-expanded={sheet} aria-controls="preview-side" onClick={() => setSheet((v) => !v)}>{sheet ? "Hide options" : "Customise"}</button>}
          <div className="min-w-0 flex-1 [&>*]:w-full">{action}</div>
        </div>
      </div>
    </div>
  );
}
