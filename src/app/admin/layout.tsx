import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import { requireAdmin } from "@/lib/plans-server";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";
export const metadata: Metadata = { title: "Admin", robots: NOINDEX };
export const dynamic = "force-dynamic";
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireAdmin(); // server-side role check; non-admins get a 404
  return (<div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6"><header className="glass flex flex-wrap items-center justify-between gap-3 p-4"><div className="flex items-center gap-4"><Logo /><span className="rounded-full bg-ink px-3 py-1 text-xs font-medium text-white">Admin</span></div><nav className="flex items-center gap-2 text-sm"><ThemeToggle /><Link className="btn-ghost !px-4 !py-2" href="/admin">Overview</Link><Link className="btn-ghost !px-4 !py-2" href="/admin/plans">Plans</Link><Link className="btn-ghost !px-4 !py-2" href="/admin/reviews">Reviews</Link><Link className="btn-ghost !px-4 !py-2" href="/admin/promotions">Promotions</Link><Link className="btn-ghost !px-4 !py-2" href="/hq">Corner HQ</Link></nav></header>{children}</div>);
}
