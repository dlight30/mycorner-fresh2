import { redirect } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";
import HQNav from "@/components/HQNav";
import Logo from "@/components/Logo";
import SignOutButton from "@/components/SignOutButton";
import ExperienceSwitch from "@/components/ExperienceSwitch";
import { loadAccount } from "@/lib/account-server";
import { hasExperience } from "@/lib/profile";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";
/** Every dashboard page: never indexed. Child pages that set only a title keep this robots value. */
export const metadata: Metadata = { title: "Corner HQ", robots: NOINDEX };
export const dynamic = "force-dynamic";
export default async function HQLayout({ children }: { children: React.ReactNode }) {
  const { user, profile: p } = await loadAccount();
  if (!user) redirect("/login");
  if (!p) redirect("/onboarding"); const has = { portfolio: hasExperience(p, "portfolio"), business: hasExperience(p, "business") };
  return (
    <div className="hq mx-auto flex min-h-screen max-w-6xl gap-6 p-4 pb-28 md:p-6">
      <aside className="glass sticky top-6 hidden h-[calc(100vh-3rem)] w-64 shrink-0 flex-col justify-between p-5 md:flex">
        <div className="space-y-6"><Logo /><ExperienceSwitch stored={p.active_experience} has={has} /><HQNav portfolio={has.portfolio} business={has.business} active={p.active_experience} /></div>
        <div className="space-y-3">
          <div className="rounded-2xl bg-white/60 p-3 text-sm"><p className="font-medium">{p.full_name}</p><p className="text-mist">@{p.username}</p></div>
          <div className="flex gap-2"><SignOutButton className="btn-ghost min-w-0 flex-1" /><ThemeToggle /></div>
        </div>
      </aside>
      <main className="min-w-0 flex-1"><div className="mb-3 flex flex-wrap items-center gap-3 md:hidden"><ExperienceSwitch stored={p.active_experience} has={has} className="min-w-0 flex-1 basis-56" /><span className="ml-auto flex items-center gap-3"><ThemeToggle /><SignOutButton className="btn-ghost shrink-0 !px-4 !py-2.5" /></span></div>{children}</main>
      <div className="glass-solid fixed backdrop-blur-md inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex items-center rounded-full p-1.5 md:hidden">
        <HQNav mobile portfolio={has.portfolio} business={has.business} active={p.active_experience} />
      </div>
    </div>
  );
}
