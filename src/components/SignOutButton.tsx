"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export default function SignOutButton({ className = "btn-ghost w-full" }: { className?: string }) {
  const router = useRouter();
  return (<button className={className} onClick={async () => { await createClient().auth.signOut(); router.push("/login"); router.refresh(); }}>Sign out</button>);
}
