import { redirect } from "next/navigation";
import OrderingSettingsForm from "@/components/OrderingSettingsForm";
import PayoutSetup from "@/components/PayoutSetup";
import type { OrderSettings } from "@/lib/business";
import { requireBusinessUser } from "@/lib/business-server";
import { flwMode } from "@/lib/flutterwave";
import { can } from "@/lib/plans";
import { getEntitlements } from "@/lib/plans-server";
export default async function Page() {
  const { sb, user, biz } = await requireBusinessUser();
  if (!biz) redirect("/hq/business/profile");
  const [ent, { data }, { data: payout }] = await Promise.all([getEntitlements(sb, "business"),
    sb.from("business_delivery_settings").select("*").eq("user_id", user.id).maybeSingle(),
    sb.from("business_payout_accounts").select("bank_name, account_name, account_last4").eq("user_id", user.id).not("flutterwave_subaccount_id", "is", null).maybeSingle()]);
  const mode = flwMode();
  const initial: OrderSettings = (data as OrderSettings | null) ?? { user_id: user.id, orders_enabled: false, delivery_enabled: false, collection_enabled: true, delivery_fee: 0, delivery_instructions: null, collection_instructions: null, allow_cash: false, allow_transfer: false, allow_online: false, track_stock: true };
  return (<div className="space-y-4"><h1 className="text-2xl font-semibold">Ordering</h1>{mode !== "off" && biz.currency === "NGN" && can(ent, "online_payments") && <PayoutSetup initial={payout} mode={mode} />}<OrderingSettingsForm initial={initial} userId={user.id} currency={biz.currency} onlineMode={flwMode()} hasSubaccount={!!data?.flutterwave_subaccount_id} can={{ cart_checkout: can(ent, "cart_checkout"), delivery_options: can(ent, "delivery_options"), online_payments: can(ent, "online_payments") }} /></div>);
}
