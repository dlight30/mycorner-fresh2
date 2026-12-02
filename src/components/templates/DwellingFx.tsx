"use client";
import { useEffect, useState } from "react";
/** Toggles an evening-light grade on every photo (a CSS filter on `.dw-img`, set through data-dusk on the page root). */
export function Dusk() {
  const [on, setOn] = useState(false);
  useEffect(() => { const root = document.querySelector<HTMLElement>("[data-dwelling]"); if (root) root.dataset.dusk = on ? "1" : "0"; }, [on]);
  return <button type="button" aria-pressed={on} onClick={() => setOn(!on)} className="rounded-full border border-current/40 px-4 py-2 text-sm transition hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 dark:hover:bg-white/10">{on ? "Daylight" : "Evening light"}</button>;
}
