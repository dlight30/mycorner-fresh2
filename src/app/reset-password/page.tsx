import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import ResetPasswordForm from "@/components/ResetPasswordForm";
import { NOINDEX } from "@/lib/seo";
export const metadata: Metadata = { title: "Choose a new password", robots: NOINDEX };
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
/** The form only renders for a real recovery session: a signed-in user AND the marker cookie that /api/auth/recovery sets after a valid email link. */
export default async function Page() {
  const { data: { user } } = await createClient().auth.getUser();
  if (!user || cookies().get("mc_recovery")?.value !== "1") redirect("/forgot-password?status=invalid");
  return <ResetPasswordForm />;
}
