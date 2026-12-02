import Link from "next/link";
import { notFound } from "next/navigation";
import CheckoutForm from "@/components/CheckoutForm";
import { getBusiness } from "@/lib/business-server";
import { flwReady, sellerCanReceiveOnline } from "@/lib/flutterwave";
export const dynamic = "force-dynamic";
export const metadata = { title: "Checkout", robots: { index: false } };
export default async function Page({ params }: { params: { username: string } }) {
  const d = await getBusiness(params.username);
  if (!d || d.preview) notFound();
  const { biz, settings } = d;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6"><h1 className="mb-6 text-2xl font-semibold tracking-tight">Checkout</h1>
      {!settings?.orders_enabled ? <div className="rounded-3xl bg-white p-10 text-center shadow-sm"><p>{biz.name} is not taking online orders right now.</p><Link href={`/${params.username}`} className="btn mt-5">Back to the shop</Link></div>
        : <CheckoutForm username={params.username.toLowerCase()} businessName={biz.name} currency={biz.currency} settings={settings} online={settings.allow_online && biz.currency === "NGN" && flwReady() && (await sellerCanReceiveOnline(biz.user_id))} />}</div>
  );
}
