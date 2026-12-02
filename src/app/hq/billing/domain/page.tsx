import Link from "next/link";
import DomainManager from "@/components/DomainManager";
import { can } from "@/lib/plans";
import { getEntitlements } from "@/lib/plans-server";
import { requireAccount, scopedProfile } from "@/lib/account-server";
import { hasExperience, parseKind, KIND_LABEL, type Kind } from "@/lib/profile";
export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: { kind?: string } }) {
  const a = await requireAccount(); const { sb, user } = a;
  const { data: d } = await sb.from("custom_domains").select("*").eq("user_id", user.id).maybeSingle();
  // A domain serves one experience. If one is already connected, that is the experience shown; otherwise the one being viewed.
  const asked = parseKind(searchParams.kind) ?? a.profile.active_experience;
  const kind: Kind = parseKind(d?.kind) ?? (hasExperience(a.profile, asked) ? asked : a.profile.account_type);
  const profile = scopedProfile(a.profile, kind); const ent = await getEntitlements(sb, kind);
  const root = process.env.NEXT_PUBLIC_ROOT_DOMAIN;
  return (
    <div className="space-y-5"><Link href="/hq/billing" className="text-sm text-mist underline">Billing</Link><h1 className="display text-[clamp(2.25rem,6vw,3.5rem)]">Domain</h1><p className="text-sm text-mist">For your {KIND_LABEL[kind]} page{d ? "" : ". Switch experience in the sidebar to connect a domain to the other page."}</p>
      <section className="glass-solid p-6"><p className="text-sm text-mist">Your My Corner address (all plans)</p><p className="mt-1 font-medium">{root ? `${profile.username}.${root}` : "Subdomains are not configured on this deployment"}</p>{root && <p className="mt-1 text-sm text-mist">Also available at /{profile.username}</p>}</section>
      <DomainManager kind={kind} domain={d} eligible={can(ent, "custom_domain")} cnameTarget={process.env.CUSTOM_DOMAIN_CNAME_TARGET ?? null} aRecord={process.env.CUSTOM_DOMAIN_A_RECORD ?? null} hosting={!!(process.env.VERCEL_API_TOKEN && process.env.VERCEL_PROJECT_ID)} />
      <p className="text-sm text-mist">You buy the domain yourself from a registrar. My Corner never sells or renews domains.</p></div>
  );
}
