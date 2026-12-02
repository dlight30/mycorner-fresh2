import BusinessTabs from "@/components/BusinessTabs";
import { requireBusinessUser } from "@/lib/business-server";
export const dynamic = "force-dynamic";
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireBusinessUser();
  return (<div className="space-y-5"><BusinessTabs />{children}</div>);
}
