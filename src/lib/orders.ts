import { money } from "@/lib/business";
export type OrderLine = { name: string; qty: number; unit_price: number; line_total: number; variants: { group: string; label: string; delta: number }[]; addons: { name: string; price: number }[] };
export type OrderJson = { ref: string; status: string; payment_method: "cash" | "transfer" | "flutterwave" | "paystack" /* "paystack" only appears on historical orders */; payment_status: string; fulfilment: "delivery" | "collection"; delivery_address: string | null; instructions: string | null; customer_name: string; customer_email: string | null; subtotal: number; delivery_fee: number; total: number; currency: string; created_at: string; items: OrderLine[]; history: { status: string; at: string }[]; business: { name: string; whatsapp: string | null; username: string }; bank_instructions: string | null; fulfilment_instructions: string | null };
export const STATUS_LABEL: Record<string, string> = { new: "New", confirmed: "Confirmed", preparing: "Preparing", ready: "Ready", out_for_delivery: "Out for delivery", completed: "Completed", cancelled: "Cancelled" };
export const PAY_LABEL: Record<string, string> = { awaiting_payment: "Awaiting payment", awaiting_confirmation: "Awaiting confirmation", paid: "Paid", failed: "Payment failed", cancelled: "Cancelled" };
export const METHOD_LABEL: Record<string, string> = { cash: "Pay on delivery or collection", transfer: "Bank transfer", flutterwave: "Online payment", paystack: "Online payment (earlier provider)" };
export const statusClass = (s: string) => ({ new: "bg-steel/15 text-steel", completed: "bg-emerald-50 text-emerald-900", cancelled: "bg-neutral-100 text-neutral-600" } as Record<string, string>)[s] ?? "bg-amber-50 text-amber-900";
export function nextStatuses(status: string, fulfilment: string): string[] {
  const m: Record<string, string[]> = { new: ["confirmed"], confirmed: ["preparing"], preparing: ["ready"], ready: fulfilment === "delivery" ? ["out_for_delivery", "completed"] : ["completed"], out_for_delivery: ["completed"] };
  return m[status] ?? [];
}
export const canCancel = (s: string) => ["new", "confirmed", "preparing", "ready", "out_for_delivery"].includes(s);
/** Customers type local numbers. For NGN shops a leading 0 becomes 234; otherwise digits are used as typed. */
export const customerWa = (phone: string, currency: string) => { const d = phone.replace(/\D/g, ""); return currency === "NGN" && d.startsWith("0") ? `234${d.slice(1)}` : d; };
export const lineDetail = (l: OrderLine) => [...l.variants.map((v) => `${v.group}: ${v.label}`), ...l.addons.map((a) => `+ ${a.name}`)].join(", ");
export function orderWaText(o: OrderJson) {
  const items = o.items.map((l) => `- ${l.qty} x ${l.name}${lineDetail(l) ? ` (${lineDetail(l)})` : ""} = ${money(l.line_total, o.currency)}`).join("\n");
  return `Hello ${o.business.name}, I have placed an order.\nOrder: ${o.ref}\nName: ${o.customer_name}\n\n${items}\n\n${o.fulfilment === "delivery" ? "Delivery" : "Collection"}\nTotal: ${money(o.total, o.currency)}`;
}

/** What the customer typed at checkout. */
export type CheckoutCustomer = { name: string; phone: string; email: string; address: string; instructions: string };
/** Leading and trailing spaces never count (the database trims the same way). Inner spaces are kept, so "Ada  Obi" and multi-word names are fine. */
export const cleanCustomer = (c: CheckoutCustomer): CheckoutCustomer => ({ name: c.name.trim(), phone: c.phone.trim(), email: c.email.trim(), address: c.address.trim(), instructions: c.instructions.trim() });
/** The first thing wrong with the customer's details, or "" when they can be submitted. Same rules the database enforces when the order is placed. */
export function customerProblem(raw: CheckoutCustomer, o: { delivery: boolean; online: boolean }): string {
  const c = cleanCustomer(raw);
  if (c.name.length < 2) return "Enter your full name.";
  if (c.phone.replace(/\D/g, "").length < 7) return "Enter a valid phone number.";
  if (o.delivery && c.address.length < 5) return "Enter your delivery address.";
  if (o.online && !/^\S+@\S+\.\S+$/.test(c.email)) return "Enter your email address to pay online.";
  return "";
}
