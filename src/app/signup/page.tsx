import type { Metadata } from "next";
import AuthForm from "@/components/AuthForm";
import { NOINDEX } from "@/lib/seo";
export const metadata: Metadata = { title: "Create your account", robots: NOINDEX };
export default function Page() { return <AuthForm mode="signup" />; }
