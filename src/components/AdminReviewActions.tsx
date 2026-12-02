"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
export default function AdminReviewActions({ id, status }: { id: string; status: "pending" | "approved" | "hidden" }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function set(s: "approved" | "hidden") { setBusy(true); setErr(""); const { error } = await createClient().from("app_reviews").update({ status: s }).eq("id", id); setBusy(false); error ? setErr(error.message) : router.refresh(); }
  async function del() { if (!confirm("Permanently remove this review?")) return; setBusy(true); setErr(""); const { error } = await createClient().from("app_reviews").delete().eq("id", id); setBusy(false); error ? setErr(error.message) : router.refresh(); }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {status !== "approved" && <button className="btn !px-4 !py-2" disabled={busy} onClick={() => set("approved")}>Approve</button>}
      {status !== "hidden" && <button className="btn-ghost !px-4 !py-2" disabled={busy} onClick={() => set("hidden")}>Hide</button>}
      <button className="btn-ghost !px-4 !py-2 !text-red-800" disabled={busy} onClick={del}>Remove</button>{err && <p role="alert" className="w-full text-sm text-red-800">{err}</p>}
    </div>);
}
