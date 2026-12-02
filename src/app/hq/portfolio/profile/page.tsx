import PortfolioProfileForm from "@/components/PortfolioProfileForm";
import { requirePortfolioUser } from "@/lib/portfolio-server";
import type { PP } from "@/lib/portfolio";
export default async function Page() {
  const { user, profile, pf } = await requirePortfolioUser();
  const initial: PP = pf ?? { user_id: user.id, display_name: profile.full_name, title: "", bio: "", category: "", location: null, avatar_path: null, contact_email: user.email ?? "", phone: null, website: null, socials: {}, template: "gallery" };
  return (<div className="space-y-4"><h1 className="text-2xl font-semibold">{pf ? "Portfolio profile" : "Set up your portfolio"}</h1><PortfolioProfileForm initial={initial} isNew={!pf} userId={user.id} /></div>);
}
