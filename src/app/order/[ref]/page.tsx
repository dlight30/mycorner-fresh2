import OrderView from "@/components/OrderView";
export const metadata = { title: "Your order", robots: { index: false, follow: false } };
export default function Page({ params, searchParams }: { params: { ref: string }; searchParams: { t?: string } }) {
  return (<div className="px-4 py-10"><OrderView refId={decodeURIComponent(params.ref)} token={typeof searchParams.t === "string" ? searchParams.t : undefined} /></div>);
}
