import { NextResponse } from "next/server";
import dns from "dns/promises";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
const vercel = () => (process.env.VERCEL_API_TOKEN && process.env.VERCEL_PROJECT_ID ? { token: process.env.VERCEL_API_TOKEN, project: process.env.VERCEL_PROJECT_ID, team: process.env.VERCEL_TEAM_ID } : null);
const vfetch = (path: string, init?: RequestInit) => { const v = vercel()!; return fetch(`https://api.vercel.com${path}${v.team ? `${path.includes("?") ? "&" : "?"}teamId=${v.team}` : ""}`, { ...init, headers: { Authorization: `Bearer ${v.token}`, "Content-Type": "application/json" }, cache: "no-store" }); };
export async function POST() {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { data: d } = await sb.from("custom_domains").select("*").eq("user_id", user.id).maybeSingle();
  if (!d) return NextResponse.json({ error: "Add a domain first." }, { status: 404 });
  const { data: ent } = await sb.rpc("my_entitlements", { p_kind: d.kind }); // the plan of the experience this domain serves
  if (ent?.features?.custom_domain !== true) return NextResponse.json({ error: "Custom domains are available on paid plans." }, { status: 403 });
  const admin = adminClient(); const checks: { method: string; success: boolean; detail: string }[] = [];
  // 1. Ownership: the TXT record must really exist in public DNS.
  let txtOk = false;
  try { const recs = (await dns.resolveTxt(`_mycorner-verify.${d.domain}`)).map((r) => r.join("")); txtOk = recs.includes(d.verification_token); checks.push({ method: "txt", success: txtOk, detail: txtOk ? "Verification record found." : recs.length ? "A TXT record exists but the value does not match." : "No verification TXT record found yet." }); }
  catch { checks.push({ method: "txt", success: false, detail: "No verification TXT record found yet (DNS can take time to update)." }); }
  // 2. Routing: informational, shows whether traffic would reach the platform.
  const cname = process.env.CUSTOM_DOMAIN_CNAME_TARGET?.toLowerCase(); const a = process.env.CUSTOM_DOMAIN_A_RECORD; let routeOk = false;
  try { const c = (await dns.resolveCname(d.domain)).map((x) => x.toLowerCase().replace(/\.$/, "")); routeOk = !!cname && c.includes(cname); } catch {}
  if (!routeOk && a) { try { routeOk = (await dns.resolve4(d.domain)).includes(a); } catch {} }
  checks.push({ method: "routing", success: routeOk, detail: routeOk ? "Domain points at My Corner." : "Domain does not point at My Corner yet." });
  // 3. SSL: only reported active when the hosting provider says so. Without hosting credentials we never claim it.
  let ssl: "none" | "pending" | "active" = "none"; let err: string | null = txtOk ? null : "Ownership not verified yet.";
  if (txtOk && vercel()) {
    try {
      const v = vercel()!; await vfetch(`/v10/projects/${v.project}/domains`, { method: "POST", body: JSON.stringify({ name: d.domain }) });
      const pd = await (await vfetch(`/v9/projects/${v.project}/domains/${d.domain}`)).json(); const cfg = await (await vfetch(`/v6/domains/${d.domain}/config`)).json();
      ssl = pd.verified === true && cfg.misconfigured === false ? "active" : "pending";
      checks.push({ method: "ssl", success: ssl === "active", detail: ssl === "active" ? "Hosting provider reports the domain is configured and secured." : "Waiting for DNS to point at the hosting provider; SSL is issued after that." });
    } catch { err = "Could not reach the hosting provider."; }
  } else if (txtOk) checks.push({ method: "ssl", success: false, detail: "Hosting provider API is not configured on this deployment, so SSL is not provisioned automatically." });
  await admin.from("custom_domains").update({ status: txtOk ? "verified" : d.status === "verified" ? "verified" : "failed", ssl_status: txtOk ? ssl : d.ssl_status, verified_at: txtOk ? d.verified_at ?? new Date().toISOString() : d.verified_at, last_checked_at: new Date().toISOString(), last_error: err }).eq("id", d.id);
  await admin.from("domain_verifications").insert(checks.map((c) => ({ domain_id: d.id, ...c })));
  return NextResponse.json({ verified: txtOk, routing: routeOk, ssl, checks });
}
