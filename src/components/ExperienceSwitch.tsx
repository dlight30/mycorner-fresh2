"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { KIND_LABEL, type Kind } from "@/lib/profile";

/** Switches the dashboard between Portfolio and Business. It only changes which side is shown; nothing is overwritten or deleted.
 *  A side the user has not activated yet shows as "Add …" and leads to the activation page. */
export default function ExperienceSwitch({ stored, has, className = "" }: { stored: Kind; has: Record<Kind, boolean>; className?: string }) {
  const path = usePathname(); const router = useRouter(); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const current: Kind = path.startsWith("/hq/portfolio") ? "portfolio" : path.startsWith("/hq/business") ? "business" : stored;
  async function go(k: Kind) {
    if (k === current && path.startsWith(`/hq/${k}`)) return;
    setBusy(true); setErr("");
    const { error } = await createClient().rpc("switch_experience", { p_kind: k });
    setBusy(false);
    if (error) return setErr(error.message.replace(/^EXPERIENCE: /, ""));
    router.push(`/hq/${k}`); router.refresh();
  }
  const base = "min-h-[44px] flex-1 whitespace-nowrap rounded-full px-3 py-2 text-center text-sm sm:px-4 font-medium transition";
  return (
    <div className={className}>
      <div className="flex rounded-full border border-white/80 bg-white/60 p-1" role="group" aria-label="Switch between Portfolio and Business">
        {(["portfolio", "business"] as const).map((k) => has[k]
          ? <button key={k} type="button" disabled={busy} aria-pressed={k === current} onClick={() => go(k)} className={`${base} ${k === current ? "bg-ink text-white" : "text-mist hover:bg-white/70"}`}>{KIND_LABEL[k]}</button>
          : <Link key={k} href={`/hq/activate?kind=${k}`} className={`${base} flex items-center justify-center text-steel hover:bg-white/70`}>Add {KIND_LABEL[k]}</Link>)}
      </div>
      {err && <p role="alert" className="mt-1.5 text-xs text-red-800">{err}</p>}
    </div>
  );
}
