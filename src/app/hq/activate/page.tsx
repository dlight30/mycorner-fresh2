import Link from "next/link";
import { redirect } from "next/navigation";
import ActivateExperience from "@/components/ActivateExperience";
import { requireAccount } from "@/lib/account-server";
import { hasExperience, parseKind } from "@/lib/profile";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: { kind?: string } }) {
  const { profile } = await requireAccount(); const kind = parseKind(searchParams.kind);
  if (!kind) return redirect("/hq");
  if (hasExperience(profile, kind)) return redirect(`/hq/${kind}`);
  return (<div className="space-y-4"><Link href="/hq" className="text-sm text-mist underline">Overview</Link><ActivateExperience kind={kind} firstUsername={profile.username} /></div>);
}
