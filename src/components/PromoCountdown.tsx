"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
const pad = (n: number) => String(n).padStart(2, "0");
/** Counts down to a fixed deadline stored in the database. It uses the server's clock (not the visitor's), so it is the same for everyone and a refresh never restarts it. */
export default function PromoCountdown({ endsAt, serverNow }: { endsAt: string; serverNow: string }) {
  const router = useRouter(); const end = Date.parse(endsAt); const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const offset = Date.parse(serverNow) - Date.now();
    const tick = () => { const ms = end - (Date.now() + offset); setLeft(Math.max(0, ms)); if (ms <= 0) { clearInterval(id); router.refresh(); } };
    const id = setInterval(tick, 1000); tick(); return () => clearInterval(id);
  }, [end, serverNow, router]);
  const s = left === null ? null : Math.floor(left / 1000); const parts = s === null ? null : [["Days", Math.floor(s / 86400)], ["Hours", Math.floor((s % 86400) / 3600)], ["Min", Math.floor((s % 3600) / 60)], ["Sec", s % 60]] as [string, number][];
  if (s === 0) return <p className="text-sm font-medium text-mist">This offer has ended. Normal prices apply.</p>;
  return (
    <div role="timer" aria-live="off" aria-label="Time left on this offer" className="flex gap-2">
      {(parts ?? [["Days", 0], ["Hours", 0], ["Min", 0], ["Sec", 0]] as [string, number][]).map(([l, v]) => (
        <div key={l} className="min-w-[3.75rem] rounded-2xl border border-white/80 bg-white/60 px-2 py-2 text-center"><p className="text-xl font-semibold tabular-nums leading-none">{parts ? pad(v) : "--"}</p><p className="mt-1 text-[11px] uppercase tracking-wider text-mist">{l}</p></div>))}
    </div>);
}
