"use client";
import { useEffect, useRef, useState } from "react";
import { isLive, type ChargeView, type Stage } from "@/lib/bank-pay";

async function post(path: string, body: unknown) {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const j = (await r?.json().catch(() => ({}))) ?? {};
  return { ok: !!r?.ok, j: j as Record<string, any> };
}

/**
 * Pay with Bank (Flutterwave / Mono). The customer chooses their bank on Mono's own page, so we collect no bank or account details and show no bank list.
 * The page only ever shows success once OUR server has verified the payment with Flutterwave and settled it in the database.
 */
export default function BankPay({ refId, secret, autoStart, probe, onPaid, onCancel }: { refId: string; secret: string; autoStart?: boolean; probe?: boolean; onPaid: () => void; onCancel?: () => void }) {
  const [view, setView] = useState<ChargeView | null>(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState(autoStart || probe || false);
  const [waited, setWaited] = useState(false); const lock = useRef(false); const started = useRef(false); const paid = useRef(false);
  const stage: Stage | null = view?.stage ?? null;

  async function start() {
    if (lock.current) return; setErr(""); lock.current = true; setBusy(true);
    const { ok, j } = await post("/api/flutterwave/mono", { ref: refId, secret });
    if (!ok) setErr(j.error ?? "Network error. Nothing was confirmed; please try again."); else setView(j as ChargeView);
    lock.current = false; setBusy(false);
  }
  async function check() { const { ok, j } = await post("/api/flutterwave/mono-status", { ref: refId, secret }); if (ok && j.stage) { setView(j as ChargeView); setWaited(false); } }

  useEffect(() => {
    if (started.current) return; started.current = true;
    if (autoStart) start().finally(() => setBusy(false));
    else if (probe) post("/api/flutterwave/mono-status", { ref: refId, secret }).then(({ ok, j }) => { if (ok && j.stage && isLive(j.stage as Stage)) setView(j as ChargeView); }).finally(() => setBusy(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Waiting on the bank: ask OUR server (which verifies with Flutterwave) until something changes.
  useEffect(() => {
    if (!stage || !["pending", "open_url", "unknown"].includes(stage)) return; let stop = false; let timer: ReturnType<typeof setTimeout>; const t0 = Date.now(); setWaited(false);
    const tick = async () => {
      if (stop) return; if (Date.now() - t0 > 240000) return setWaited(true);
      const { ok, j } = await post("/api/flutterwave/mono-status", { ref: refId, secret }); if (stop) return;
      if (ok && j.stage && j.stage !== stage) return setView(j as ChargeView);
      timer = setTimeout(tick, 4000);
    };
    timer = setTimeout(tick, 3000); return () => { stop = true; clearTimeout(timer); };
  }, [stage, refId, secret]);
  useEffect(() => { if (stage === "success" && !paid.current) { paid.current = true; onPaid(); } }, [stage, onPaid]);

  const box = "space-y-3 rounded-2xl bg-neutral-50 p-4 text-sm";
  if (busy && !view) return <div className={box} role="status" aria-live="polite"><p className="font-medium">{autoStart ? "Starting your bank payment…" : "Checking…"}</p><p className="text-mist">Please keep this page open.</p></div>;
  if (stage === "success") return <div className="space-y-1 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900" role="status"><p className="font-medium">Payment confirmed</p><p>Your bank payment was verified and your order is paid.</p></div>;
  if (stage === "pending" || stage === "open_url" || stage === "unknown") return (
    <div className={box} role="status" aria-live="polite">
      <p className="font-medium">{stage === "open_url" ? "Continue with your bank" : "Waiting for your bank to confirm"}</p>
      <p className="text-mist">{view?.message || "This usually takes under a minute. Keep this page open; we will update it automatically."}</p>
      {view?.url && <a className="btn w-full" href={view.url} target="_blank" rel="noopener noreferrer">Open your bank</a>}
      {waited ? <><p className="text-amber-900">Still waiting. If you approved the payment, your order updates on its own once your bank confirms. You can also check again.</p><button type="button" className="btn-ghost w-full" onClick={check}>Check again</button></> : <p className="text-xs text-mist">Do not pay again while this is pending.</p>}
    </div>
  );
  return (
    <div className="space-y-3">
      {stage === "failed" && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{view?.message || "The payment did not go through."} If your bank shows a debit, do not pay again: your order updates once the bank confirms.</p>}
      <p className="text-sm text-mist">You will choose your bank and approve the payment on your bank’s secure page. We never see your bank login or PIN.</p>
      {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
      <div className="flex flex-wrap gap-2"><button type="button" className="btn" disabled={busy} onClick={start}>{busy ? "Starting…" : stage === "failed" ? "Try again" : "Pay with bank"}</button>{onCancel && <button type="button" className="btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>}</div>
    </div>
  );
}
