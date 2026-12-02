import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { parseKind } from "@/lib/profile";
/** Cancelling stops renewal reminders and keeps access until the paid period ends. Flutterwave subscriptions are one payment per period, so there is nothing to disable at the provider. */
export async function POST(req: Request) {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const kind = parseKind((await req.json().catch(() => ({}))).kind);
  if (!kind) return NextResponse.json({ error: "Choose which plan to cancel." }, { status: 400 });
  const { error } = await sb.rpc("cancel_my_subscription", { p_kind: kind });
  if (error) return NextResponse.json({ error: error.message.replace(/^BILLING: /, "") }, { status: 422 });
  return NextResponse.json({ ok: true });
}
