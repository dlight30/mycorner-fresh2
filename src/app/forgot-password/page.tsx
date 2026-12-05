import type { Metadata } from "next";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";
import { NOINDEX } from "@/lib/seo";
export const metadata: Metadata = { title: "Reset your password", robots: NOINDEX };
export const dynamic = "force-dynamic";
export default function Page({ searchParams }: { searchParams: { status?: string } }) {
  return <ForgotPasswordForm invalidLink={searchParams.status === "invalid"} />;
}
