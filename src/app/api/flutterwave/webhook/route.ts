import { NextResponse } from "next/server";
import { flwSettle, validHash } from "@/lib/flutterwave";

/**
 * Flutterwave webhook. Order of trust:
 *   1. `verif-hash` must equal FLW_SECRET_HASH, otherwise the request is discarded (401).
 *   2. The body is only a hint about WHICH transaction to look at. flwSettle re-fetches it from Flutterwave and the database checks status, reference, currency and amount.
 *   3. Duplicate deliveries are harmless: settlement is idempotent.
 * 200 acknowledges. 500 (only for transient problems) asks Flutterwave to retry. Flutterwave also retries on any non-200.
 */
export async function POST(req: Request) {
  if (!validHash(req.headers.get("verif-hash"))) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  let ev: { event?: string; data?: { id?: number | string; tx_ref?: string; status?: string } };
  try { ev = await req.json(); } catch { return NextResponse.json({ error: "Bad payload" }, { status: 400 }); }
  const d = ev.data ?? {};
  // Only payment events about transactions that are ours. Anything else (transfers, bill payments, other products) is acknowledged and ignored.
  if (ev.event !== "charge.completed" || d.id == null || typeof d.tx_ref !== "string" || !/^MC(FW|SUB)-/.test(d.tx_ref)) return NextResponse.json({ ok: true, ignored: true });
  const r = await flwSettle({ id: d.id, txRef: d.tx_ref, eventId: `charge.completed:${d.id}:${String(d.status ?? "")}` });
  if (r === "error" || r === "verify_failed") return NextResponse.json({ error: "retry" }, { status: 500 });
  return NextResponse.json({ ok: true, result: r });
}
