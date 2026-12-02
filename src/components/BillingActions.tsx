"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
export default function BillingActions({ status, canReactivate, kind }: { status: string; canReactivate: boolean; kind: "portfolio" | "business" }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function cancel() {
    if (!confirm("Cancel your subscription? You keep your paid features until the end of the period you already paid for. Your content is never deleted.")) return;
    setBusy(true); setErr(""); const r = await fetch("/api/billing/cancel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind }) }); const j = await r.json().catch(() => ({})); setBusy(false);
    r.ok ? router.refresh() : setErr(j.error ?? "Could not cancel.");
  }
  async function reactivate() { setBusy(true); setErr(""); const { error } = await createClient().rpc("reactivate_my_subscription", { p_kind: kind }); setBusy(false); error ? setErr(error.message.replace(/^BILLING: /, "")) : router.refresh(); }
  return (
    <div className="space-y-2"><div className="flex flex-wrap gap-2">
      {["active", "past_due"].includes(status) && <button className="btn-ghost !text-red-800" disabled={busy} onClick={cancel}>Cancel subscription</button>}
      {status === "cancelled" && canReactivate && <button className="btn" disabled={busy} onClick={reactivate}>Reactivate subscription</button>}
      {status === "cancelled" && !canReactivate && <p className="text-sm text-mist">To continue after this period, choose a plan below.</p>}</div>
      {err && <p role="alert" className="text-sm text-red-800">{err}</p>}</div>
  );
}
