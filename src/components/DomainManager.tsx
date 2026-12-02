"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
type D = { domain: string; verification_token: string; status: string; ssl_status: string; last_checked_at: string | null; last_error: string | null };
export default function DomainManager({ domain, eligible, kind, cnameTarget, aRecord, hosting }: { domain: D | null; eligible: boolean; kind: "portfolio" | "business"; cnameTarget: string | null; aRecord: string | null; hosting: boolean }) {
  const router = useRouter(); const [val, setVal] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [checks, setChecks] = useState<{ method: string; success: boolean; detail: string }[]>([]);
  async function add(e: React.FormEvent) { e.preventDefault(); setBusy(true); setErr(""); const { error } = await createClient().rpc("request_custom_domain", { p_domain: val, p_kind: kind }); setBusy(false); error ? setErr(error.message.replace(/^BILLING: /, "")) : (setVal(""), router.refresh()); }
  async function verify() { setBusy(true); setErr(""); const r = await fetch("/api/domains/verify", { method: "POST" }); const j = await r.json().catch(() => ({})); setBusy(false); if (!r.ok) return setErr(j.error ?? "Check failed."); setChecks(j.checks ?? []); router.refresh(); }
  async function remove() { if (!confirm("Disconnect this domain? Your page stays available on your My Corner address.")) return; setBusy(true); await fetch("/api/domains/remove", { method: "POST" }); setBusy(false); setChecks([]); router.refresh(); }
  const code = "rounded-xl bg-white/80 px-3 py-2 font-mono text-xs break-all";
  if (!eligible && !domain) return <div className="glass-solid p-6"><p className="font-medium">Custom domains are available on paid plans.</p><p className="mt-1 text-sm text-mist">Upgrade, then connect a domain you bought from any registrar. Your My Corner address always works.</p><a href="/hq/billing" className="btn mt-4">View plans</a></div>;
  return (
    <div className="space-y-5">
      {!eligible && domain && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Your plan no longer includes custom domains, so this domain is paused. Your page still works on your My Corner address. Renew to reconnect.</p>}
      {!domain ? <form onSubmit={add} className="glass-solid flex flex-wrap gap-3 p-5" noValidate><input className="field max-w-sm" aria-label="Domain" placeholder="shop.yourdomain.com" value={val} onChange={(e) => setVal(e.target.value)} /><button className="btn" disabled={busy}>Add domain</button></form> : (
        <div className="glass-solid space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">{domain.domain}</h2><div className="flex gap-2 text-sm"><span className={`rounded-full px-3 py-1 font-medium ${domain.status === "verified" ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>Ownership: {domain.status === "verified" ? "Verified" : domain.status === "failed" ? "Not verified" : "Pending"}</span><span className={`rounded-full px-3 py-1 font-medium ${domain.ssl_status === "active" ? "bg-emerald-50 text-emerald-900" : "bg-steel/10 text-steel"}`}>SSL: {domain.ssl_status === "active" ? "Active" : domain.ssl_status === "pending" ? "Pending" : "Not active"}</span></div></div>
          <ol className="space-y-4 text-sm"><li><p className="font-medium">1. Prove you own it. Add this TXT record at your registrar:</p><div className="mt-2 grid gap-2 sm:grid-cols-[160px_1fr]"><p className="text-mist">Name / host</p><p className={code}>_mycorner-verify</p><p className="text-mist">Value</p><p className={code}>{domain.verification_token}</p></div></li>
            <li><p className="font-medium">2. Point the domain at My Corner:</p><div className="mt-2 grid gap-2 sm:grid-cols-[160px_1fr]">{cnameTarget && <><p className="text-mist">CNAME (for subdomains)</p><p className={code}>{cnameTarget}</p></>}{aRecord && <><p className="text-mist">A record (root domain)</p><p className={code}>{aRecord}</p></>}{!cnameTarget && !aRecord && <p className="text-mist sm:col-span-2">The platform has not published DNS targets yet. Ask the My Corner team.</p>}</div></li>
            <li><p className="font-medium">3. Check.</p><p className="text-mist">DNS changes can take from minutes to a day. The domain is only shown as verified when the TXT record is genuinely found.</p></li></ol>
          {!hosting && <p className="rounded-2xl bg-steel/10 px-4 py-3 text-sm">SSL certificates are issued by the hosting provider. On this deployment the hosting API is not configured, so the domain must also be added in the hosting dashboard before SSL can become active.</p>}
          {checks.length > 0 && <ul className="space-y-1 text-sm">{checks.map((c, i) => <li key={i} className={c.success ? "text-emerald-900" : "text-mist"}>{c.success ? "✓" : "•"} {c.detail}</li>)}</ul>}
          {domain.last_checked_at && <p className="text-xs text-mist">Last checked {new Date(domain.last_checked_at).toLocaleString()}</p>}
          <div className="flex flex-wrap gap-3"><button className="btn" onClick={verify} disabled={busy || !eligible}>{busy ? "Checking DNS…" : "Verify DNS"}</button><button className="btn-ghost !text-red-800" onClick={remove} disabled={busy}>Disconnect domain</button></div></div>)}
      {err && <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
    </div>
  );
}
