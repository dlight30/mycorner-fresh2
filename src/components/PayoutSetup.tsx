"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
type Acc = { bank_name: string; account_name: string; account_last4: string } | null;
/** Where the owner's share of online sales is paid. The server verifies the account with the bank via Flutterwave; the full number is never kept. */
export default function PayoutSetup({ initial, mode }: { initial: Acc; mode: "test" | "live" }) {
  const router = useRouter(); const [account, setAccount] = useState<Acc>(initial); const [editing, setEditing] = useState(!initial);
  const [banks, setBanks] = useState<{ name: string; code: string }[]>([]); const [bank, setBank] = useState(""); const [num, setNum] = useState(""); const [found, setFound] = useState("");
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  useEffect(() => {
    if (!editing || banks.length) return;
    fetch("/api/business/payout").then((r) => r.json()).then((j) => (j.banks?.length ? setBanks(j.banks) : setMsg({ ok: false, t: j.error ?? "Could not load the bank list. Refresh and try again." }))).catch(() => setMsg({ ok: false, t: "Could not load the bank list. Refresh and try again." }));
  }, [editing, banks.length]);
  async function send(action: "resolve" | "save") {
    setBusy(true); setMsg(null);
    const r = await fetch("/api/business/payout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, bank_code: bank, account_number: num, confirm_name: found }) }).catch(() => null);
    const j = (await r?.json().catch(() => ({}))) ?? {}; setBusy(false);
    if (!r?.ok) return setMsg({ ok: false, t: j.error ?? "Network error. Try again." });
    if (action === "resolve") return setFound(j.account_name);
    setAccount(j.account); setEditing(false); setFound(""); setNum(""); setBank(""); setMsg({ ok: true, t: "Payout account saved." }); router.refresh();
  }
  return (
    <section className="glass-solid space-y-3 p-6"><h2 className="font-semibold">Payout account</h2>
      <p className="text-sm text-mist">Flutterwave settles your share of each online sale to this account. My Corner only receives its plan commission. {mode === "test" ? "Flutterwave is in test mode, so no real money moves yet." : ""}</p>
      {account && !editing && <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-steel/10 px-4 py-3 text-sm"><span><b>{account.bank_name}</b> · ····{account.account_last4}<br />{account.account_name}</span><button type="button" className="btn-ghost !px-4 !py-2" onClick={() => { setEditing(true); setFound(""); setMsg(null); }}>Change</button></div>}
      {editing && <div className="space-y-3">
        <select className="field" aria-label="Bank" value={bank} onChange={(e) => { setBank(e.target.value); setFound(""); }}><option value="">{banks.length ? "Choose your bank" : "Loading banks…"}</option>{banks.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}</select>
        <input className="field" aria-label="Account number" inputMode="numeric" autoComplete="off" placeholder="10-digit account number" value={num} onChange={(e) => { setNum(e.target.value.replace(/\D/g, "").slice(0, 10)); setFound(""); }} />
        {!found && <button type="button" className="btn" disabled={busy || !bank || num.length !== 10} onClick={() => send("resolve")}>{busy ? "Checking" : "Check account"}</button>}
        {found && <div className="space-y-3"><p role="status" className="rounded-2xl bg-steel/10 px-4 py-3 text-sm">Account name from the bank: <b>{found}</b>. Only save it if this is your own business account.</p>
          <div className="flex flex-wrap gap-2"><button type="button" className="btn" disabled={busy} onClick={() => send("save")}>{busy ? "Saving" : "Yes, save this account"}</button><button type="button" className="btn-ghost" onClick={() => setFound("")}>Not right</button>{account && <button type="button" className="btn-ghost" onClick={() => { setEditing(false); setFound(""); }}>Cancel</button>}</div></div>}
      </div>}
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-2xl px-4 py-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`}>{msg.t}</p>}
    </section>
  );
}
