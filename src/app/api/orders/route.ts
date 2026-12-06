import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { flwReady } from "@/lib/flutterwave";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Trim BEFORE cutting to the limit, so leading spaces cannot push real characters past it.
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
// A quote only prices the cart: place_order returns before anything is stored. The database still validates the customer fields first, and at quote time
// (checkout page just opened) the customer has typed nothing, which made every checkout fail with "Enter your full name.". Quotes therefore use details that
// pass that validation and are never saved. A real order (quote false) always uses what the customer entered and is fully validated.
const QUOTE_CUSTOMER = { name: "Price quote", phone: "0000000", email: "", address: "Price quote", instructions: "" };
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const quote = b.quote === true;
  if (!quote && !UUID.test(String(b.key))) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  if (!Array.isArray(b.lines) || b.lines.length < 1 || b.lines.length > 30) return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
  const lines = [];
  for (const l of b.lines) {
    const ids = (x: unknown) => (Array.isArray(x) && x.length <= 20 && x.every((i) => UUID.test(String(i))) ? x.map(String) : null);
    if (!UUID.test(String(l?.item_id)) || !Number.isInteger(l?.qty) || l.qty < 1 || l.qty > 99 || !ids(l.variant_ids) || !ids(l.addon_ids)) return NextResponse.json({ error: "Your cart contains an invalid item. Remove it and try again." }, { status: 400 });
    lines.push({ item_id: l.item_id, qty: l.qty, variant_ids: l.variant_ids, addon_ids: l.addon_ids });
  }
  const c = b.customer ?? {}; const method = String(b.method ?? "cash");
  if (!quote && method === "flutterwave" && !flwReady()) return NextResponse.json({ error: "Online payment is not available right now. Choose another payment method." }, { status: 400 });
  if (!quote && method === "flutterwave" && !/^\S+@\S+\.\S+$/.test(str(c.email, 120))) return NextResponse.json({ error: "Enter your email address to pay online." }, { status: 422 });
  const { data, error } = await createClient().rpc("place_order", {
    p_username: str(b.username, 40), p_key: quote ? crypto.randomUUID() : b.key,
    p_customer: quote ? QUOTE_CUSTOMER : { name: str(c.name, 80), phone: str(c.phone, 30), email: str(c.email, 120), address: str(c.address, 300), instructions: str(c.instructions, 500) },
    p_fulfilment: str(b.fulfilment, 12), p_method: method, p_lines: lines, p_commit: !quote,
  });
  if (error) { const m = error.message.startsWith("ORDER: ") ? error.message.slice(7) : null; return NextResponse.json({ error: m ?? "We could not place your order. Please try again." }, { status: m ? 422 : 500 }); }
  return NextResponse.json(data);
}
