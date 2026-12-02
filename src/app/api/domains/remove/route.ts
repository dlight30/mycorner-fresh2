import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export async function POST() {
  const sb = createClient(); const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { data: d } = await sb.from("custom_domains").select("domain").eq("user_id", user.id).maybeSingle();
  const { error } = await sb.rpc("remove_custom_domain"); if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (d && process.env.VERCEL_API_TOKEN && process.env.VERCEL_PROJECT_ID) { // best effort: release it from the hosting project too
    const t = process.env.VERCEL_TEAM_ID ? `?teamId=${process.env.VERCEL_TEAM_ID}` : "";
    await fetch(`https://api.vercel.com/v9/projects/${process.env.VERCEL_PROJECT_ID}/domains/${d.domain}${t}`, { method: "DELETE", headers: { Authorization: `Bearer ${process.env.VERCEL_API_TOKEN}` } }).catch(() => null);
  }
  return NextResponse.json({ ok: true });
}
