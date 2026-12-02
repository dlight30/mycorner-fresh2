"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { STATUS_LABEL, canCancel, nextStatuses } from "@/lib/orders";
export default function OrderActions({ orderId, status, fulfilment, method, payStatus, waHref }: { orderId: string; status: string; fulfilment: string; method: string; payStatus: string; waHref: string | null }) {
  const router = useRouter(); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>) { setBusy(true); setErr(""); const { error } = await fn(); setBusy(false); if (error) setErr(error.message.replace(/^ORDER: /, "")); else router.refresh(); }
  const sb = createClient(); const next = nextStatuses(status, fulfilment);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {next.map((s) => <button key={s} className="btn" disabled={busy} onClick={() => run(() => sb.rpc("update_order_status", { p_order: orderId, p_to: s }))}>Mark {STATUS_LABEL[s].toLowerCase()}</button>)}
        {canCancel(status) && <button className="btn-ghost !text-red-800" disabled={busy} onClick={() => { const n = prompt("Cancel this order? Stock will be restored. Add a reason (optional):"); if (n !== null) run(() => sb.rpc("update_order_status", { p_order: orderId, p_to: "cancelled", p_note: n || null })); }}>Cancel order</button>}
        {["cash", "transfer"].includes(method) && payStatus !== "paid" && status !== "cancelled" && <button className="btn-ghost" disabled={busy} onClick={() => confirm(method === "transfer" ? "Confirm the transfer has reached your account?" : "Confirm you received the cash?") && run(() => sb.rpc("confirm_manual_payment", { p_order: orderId }))}>Mark payment received</button>}
        {waHref && <a className="btn-ghost" href={waHref} target="_blank" rel="noopener noreferrer">Message on WhatsApp</a>}
      </div>
      {method === "flutterwave" && payStatus !== "paid" && <p className="text-sm text-mist">Online payments are marked paid only after Flutterwave verifies them. You cannot mark them manually.</p>}
      {status === "cancelled" && payStatus === "paid" && <p className="text-sm text-mist">This order was paid before it was cancelled. Any refund must be handled by you directly.</p>}
      {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
    </div>
  );
}
