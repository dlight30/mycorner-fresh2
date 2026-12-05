import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";
import { NOINDEX } from "@/lib/seo";
export const metadata: Metadata = { title: "Sign in", robots: NOINDEX };
import { safeNext } from "@/lib/redirect";
export const dynamic = "force-dynamic";
export default function Page({ searchParams }: { searchParams: { next?: string; notice?: string } }) {
  return <AuthForm mode="login" next={safeNext(searchParams.next)} notice={searchParams.notice?.slice(0, 300) ?? ""} />;
}
