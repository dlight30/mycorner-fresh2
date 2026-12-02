import { NextResponse } from "next/server";
import { fail, monoState, payableOrder } from "@/lib/bank-charge";
/** Poll an in-progress bank payment. Success only ever means "verified with Flutterwave and settled in our database". */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const p = await payableOrder(b?.ref, b?.secret); if ("err" in p) return p.err;
  const { rec, orderId } = p;
  if (rec?.status === "paid") return NextResponse.json({ stage: "success" });
  if (rec?.charge_channel !== "bank" || !rec.provider_reference) return fail("There is no bank payment in progress for this order.", 409);
  const redirect = (rec.provider_payload as { mono_redirect?: string } | null)?.mono_redirect ?? null;
  return NextResponse.json(await monoState(orderId, rec.provider_reference, redirect));
}
