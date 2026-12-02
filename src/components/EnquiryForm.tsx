"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
export default function EnquiryForm({ userId, name }: { userId: string; name: string }) {
  const [f, setF] = useState({ name: "", email: "", message: "", website: "" }); const [st, setSt] = useState<"idle" | "busy" | "done">("idle"); const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (f.website) return setSt("done");
    if (f.name.trim().length < 2) return setErr("Enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr("Enter a valid email so they can reply.");
    if (f.message.trim().length < 5) return setErr("Write a short message.");
    setSt("busy");
    const { error } = await createClient().from("portfolio_enquiries").insert({ portfolio_user_id: userId, name: f.name.trim(), email: f.email.trim(), message: f.message.trim() });
    if (error) { setSt("idle"); return setErr("Your message could not be sent. Please try again."); }
    setSt("done");
  }
  if (st === "done") return <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-4 text-sm text-emerald-900">Message sent. {name} will reply to your email.</p>;
  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <div className="grid gap-3 sm:grid-cols-2"><input className="field" aria-label="Your name" placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /><input className="field" type="email" aria-label="Your email" placeholder="Your email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
      <textarea className="field min-h-28" aria-label="Message" placeholder="How can they help?" maxLength={2000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      <input tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
      {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
      <button className="btn" disabled={st === "busy"}>{st === "busy" ? "Sending" : "Send enquiry"}</button>
    </form>
  );
}
