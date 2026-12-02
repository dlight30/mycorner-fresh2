import PortfolioTabs from "@/components/PortfolioTabs";
import { requirePortfolioUser } from "@/lib/portfolio-server";
export const dynamic = "force-dynamic";
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requirePortfolioUser();
  return (<div className="space-y-5"><PortfolioTabs />{children}</div>);
}
