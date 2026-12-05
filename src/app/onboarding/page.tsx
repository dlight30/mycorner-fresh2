import { redirect } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";
import OnboardingForm from "@/components/OnboardingForm";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";
export const metadata: Metadata = { title: "Set up your corner", robots: NOINDEX };
export const dynamic = "force-dynamic";
export default async function Page() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("profiles").select("id").eq("user_id", user.id).maybeSingle();
  if (data) redirect("/hq");
  return (<main className="mx-auto max-w-xl px-5 py-10"><div className="relative mb-8 flex justify-center"><Logo /><ThemeToggle className="absolute right-0 top-1/2 -translate-y-1/2" /></div><OnboardingForm defaultName={typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name.slice(0, 80) : typeof user.user_metadata?.name === "string" ? user.user_metadata.name.slice(0, 80) : ""} /></main>);
}
