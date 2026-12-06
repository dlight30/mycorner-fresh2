// Route-level tests for the seller payout account: GET/POST /api/business/payout (bank list, account check, save).
// The real route handler and src/lib/flutterwave.ts run unchanged. Only the edges are replaced: Flutterwave is a scripted stand-in for api.flutterwave.com
// (global fetch), Supabase is an in-memory fake that enforces the same unique rules as the migrations, and next/server is a minimal shim.
// So this proves WHAT WE SEND to Flutterwave, how we react to its answers, and what we store/log. It does NOT prove how the real Flutterwave account answers:
// that depends on your account and can only be seen in the server log of a real save attempt (see the "payout_failed" lines).
// Run: npx tsx tests/payout-account.test.ts
import assert from "node:assert/strict";
import Module from "node:module";

process.env.SUPABASE_SERVICE_ROLE_KEY = "svc"; process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:1"; process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
process.env.FLW_SECRET_KEY = "FLWSECK-SECRETSECRETSECRET-X";
let pass = 0; const t = async (name: string, fn: () => void | Promise<void>) => { try { await fn(); pass++; } catch (e: any) { console.log("FAIL", name, "\n  ", e?.message ?? e); process.exitCode = 1; } };

// ---- minimal stand-ins for modules the route imports ----
const fakeNext = { NextResponse: { json: (body: unknown, init?: { status?: number }) => new Response(JSON.stringify(body), { status: init?.status ?? 200, headers: { "content-type": "application/json" } }) } };
type Row = Record<string, any>;
let tables: Record<string, Row[]>; let dbError: Record<string, { code: string; message: string }>; let user: { id: string; email?: string } | null; let entitled = true;
const fk: Record<string, string> = { business_payout_accounts: "user_id", business_delivery_settings: "user_id" };
const uniques: Record<string, string[]> = { business_payout_accounts: ["user_id", "flutterwave_subaccount_id"], business_delivery_settings: ["user_id"] };
function table(name: string) {
  const f: { op: string; col: string; v: any }[] = []; let up: Row | null = null; let lim = Infinity;
  const rows = () => (tables[name] ??= []);
  const match = () => rows().filter((r) => f.every((x) => x.op === "eq" ? r[x.col] === x.v : x.op === "neq" ? r[x.col] !== x.v : x.op === "notnull" ? r[x.col] != null : true)).slice(0, lim);
  const b: any = {
    select: () => b, eq: (col: string, v: any) => (f.push({ op: "eq", col, v }), b), neq: (col: string, v: any) => (f.push({ op: "neq", col, v }), b),
    not: (col: string, _is: string, _v: any) => (f.push({ op: "notnull", col, v: null }), b), limit: (n: number) => (lim = n, b),
    upsert: (row: Row, o: { onConflict: string }) => { up = { row, key: o.onConflict }; return b; },
    maybeSingle: async () => ({ data: match()[0] ?? null, error: null }),
    then: (res: any, rej: any) => Promise.resolve(run()).then(res, rej),
  };
  function run() {
    if (!up) return { data: match(), error: null };
    if (dbError[name]) return { data: null, error: dbError[name] };
    const { row, key } = up as any; const list = rows(); const i = list.findIndex((r) => r[key] === row[key]);
    for (const col of uniques[name] ?? []) { if (col !== key && row[col] != null && list.some((r, j) => j !== i && r[col] === row[col])) return { data: null, error: { code: "23505", message: `duplicate key value violates unique constraint on ${col}` } }; }
    if (i >= 0) Object.assign(list[i], row); else list.push({ ...row });
    return { data: null, error: null };
  }
  return b;
}
// Mirrors public.save_flw_payout_account (migration 022): one transaction, the live rules (RS_ id format, payout_has_a_subaccount check, unique subaccount id),
// and a full rollback when any statement fails.
async function rpc(fn: string, a: Row) {
  if (fn !== "save_flw_payout_account") return { data: null, error: { code: "PGRST202", message: `Could not find the function public.${fn}` } };
  if (dbError.__rpc__) return { data: null, error: dbError.__rpc__ };
  const snap = JSON.stringify(tables); const fail = (error: { code: string; message: string }) => { tables = JSON.parse(snap); return { data: null, error }; };
  if (!/^RS_[A-Za-z0-9]+$/.test(String(a.p_subaccount ?? ""))) return fail({ code: "22023", message: "p_subaccount must be a Flutterwave subaccount id" });
  if (dbError.business_payout_accounts) return fail(dbError.business_payout_accounts);
  const pay = (tables.business_payout_accounts ??= []); const i = pay.findIndex((r) => r.user_id === a.p_user);
  const row: Row = { ...(i >= 0 ? pay[i] : {}), user_id: a.p_user, bank_code: a.p_bank_code, bank_name: a.p_bank_name, account_name: a.p_account_name, account_last4: a.p_last4, flutterwave_subaccount_id: a.p_subaccount };
  if (row.flutterwave_subaccount_id == null && row.subaccount_code == null) return fail({ code: "23514", message: 'new row for relation "business_payout_accounts" violates check constraint "payout_has_a_subaccount"' });
  if (pay.some((r, j) => j !== i && r.flutterwave_subaccount_id === row.flutterwave_subaccount_id)) return fail({ code: "23505", message: "duplicate key value violates unique constraint" });
  if (i >= 0) pay[i] = row; else pay.push(row);
  if (dbError.business_delivery_settings) return fail(dbError.business_delivery_settings);
  const del = (tables.business_delivery_settings ??= []); const k = del.findIndex((r) => r.user_id === a.p_user);
  if (k >= 0) del[k].flutterwave_subaccount_id = a.p_subaccount; else del.push({ user_id: a.p_user, flutterwave_subaccount_id: a.p_subaccount });
  return { data: null, error: null };
}
const fakeAdmin = { adminClient: () => ({ from: table, rpc }) };
const fakeServer = { createClient: () => ({
  auth: { getUser: async () => ({ data: { user } }) },
  from: (n: string) => n === "business_payout_accounts" ? table(n) : n === "profiles" ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { account_type: "business", second_username: null } }) }) }) } : { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: bizRow }) }) }) },
  rpc: async () => ({ data: { features: { online_payments: entitled } }, error: null }),
}) };
const fakePlansServer = { getEntitlements: async (sb: any) => (await sb.rpc("my_entitlements", {})).data };
let bizRow: Row | null;
const M: any = Module; const load = M._load;
M._load = function (request: string, ...rest: any[]) {
  if (request === "next/server") return fakeNext;
  if (/(?:^@\/|\/)lib\/plans-server$/.test(request)) return fakePlansServer;
  const m = /(?:^@\/|\/)lib\/supabase\/(server|admin)$/.exec(request); if (m) return m[1] === "server" ? fakeServer : fakeAdmin;
  return load.call(this, request, ...rest);
};

// ---- scripted api.flutterwave.com ----
type Call = { url: string; method: string; body: any; auth: string };
let calls: Call[] = []; let script: (c: Call) => { status?: number; json?: any; throws?: boolean };
globalThis.fetch = (async (url: any, init: any = {}) => {
  const c: Call = { url: String(url), method: init.method ?? "GET", body: init.body ? JSON.parse(init.body) : undefined, auth: init.headers?.Authorization }; calls.push(c);
  const r = script(c); if (r.throws) throw new TypeError("fetch failed");
  return new Response(JSON.stringify(r.json ?? {}), { status: r.status ?? 200 });
}) as any;

// ---- capture server logs so we can assert on them (and that nothing sensitive is in them) ----
const logs: string[] = []; const origErr = console.error; const origInfo = console.info;
console.error = (...a: any[]) => { logs.push(a.join(" ")); }; console.info = (...a: any[]) => { logs.push(a.join(" ")); };

const BANKS = { status: "success", data: [{ name: "Access Bank", code: "044" }, { name: "GTBank", code: "058" }] };
const NUM = "0690000031"; const RS = "RS_ABC123DEF456";
const happy = (c: Call) => {
  if (c.url.endsWith("/banks/NG")) return { json: BANKS };
  if (c.url.endsWith("/accounts/resolve")) return { json: { status: "success", data: { account_number: NUM, account_name: "ADA OBI" } } };
  if (c.url.endsWith("/subaccounts") && c.method === "POST" && !c.body?.business_email) return { status: 400, json: { status: "error", message: "business_email is required", data: null } };
  if (c.url.endsWith("/subaccounts") && c.method === "POST") return { json: { status: "success", message: "Subaccount created", data: { id: 77, subaccount_id: RS, bank_name: "ACCESS BANK NIGERIA" } } };
  return { status: 404, json: { status: "error", message: "unexpected " + c.method + " " + c.url } };
};
let n = 0;
const BIZ_EMAIL = "hello@adabakes.example", ACCT_EMAIL = "ada.owner@example.com";
const fresh = (over: { phone?: string | null; id?: string; bizEmail?: string | null; acctEmail?: string | null } = {}) => {
  calls = []; script = happy; logs.length = 0; tables = {}; dbError = {}; entitled = true;
  user = { id: over.id ?? `u${++n}`, email: over.acctEmail === undefined ? ACCT_EMAIL : (over.acctEmail ?? undefined) };
  bizRow = { name: "Ada Bakes", currency: "NGN", whatsapp: over.phone === undefined ? "+234 801 234 5678" : over.phone, contact_email: over.bizEmail === undefined ? BIZ_EMAIL : over.bizEmail };
};
const req = (body: unknown) => new Request("https://mycorner.sbs/api/business/payout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const save = (over: Record<string, unknown> = {}) => ({ action: "save", bank_code: "044", account_number: NUM, confirm_name: "ADA OBI", ...over });
const subCalls = () => calls.filter((c) => c.url.endsWith("/subaccounts") && c.method === "POST");
const allLogs = () => logs.join("\n");

(async () => {
  const route = await import("../src/app/api/business/payout/route");
  const post = async (body: unknown) => { const res = await route.POST(req(body)); return { status: res.status, json: await res.json() as any }; };

  await t("GET: loads the Nigerian bank list from Flutterwave (GET /v3/banks/NG, Bearer key) and returns no saved account yet", async () => {
    fresh(); const res = await route.GET(); const j = await res.json() as any;
    assert.equal(res.status, 200); assert.deepEqual(j.banks.map((b: any) => b.code), ["044", "058"]); assert.equal(j.account, null);
    assert.equal(calls.some((c) => c.url === "https://api.flutterwave.com/v3/banks/NG" && c.method === "GET" && c.auth === "Bearer " + process.env.FLW_SECRET_KEY), true);
  });

  await t("VALID account, check step: resolves through POST /v3/accounts/resolve with account_bank + account_number and returns the bank's name", async () => {
    fresh(); const r = await post({ action: "resolve", bank_code: "044", account_number: NUM });
    assert.equal(r.status, 200); assert.equal(r.json.account_name, "ADA OBI");
    const c = calls.find((x) => x.url.endsWith("/accounts/resolve"))!; assert.equal(c.method, "POST"); assert.deepEqual(c.body, { account_number: NUM, account_bank: "044" });
    assert.equal(subCalls().length, 0, "resolve must not create anything at Flutterwave");
  });

  await t("VALID account, save: sends the documented POST /v3/subaccounts body, stores RS id in BOTH tables, keeps only last 4 digits, and it can be read back", async () => {
    fresh({ id: "owner" }); const r = await post(save());
    assert.equal(r.status, 200); assert.deepEqual(r.json, { ok: true, account: { bank_name: "Access Bank", account_name: "ADA OBI", account_last4: "0031" } });
    const c = subCalls(); assert.equal(c.length, 1); assert.equal(c[0].auth, "Bearer " + process.env.FLW_SECRET_KEY);
    assert.deepEqual(c[0].body, { account_bank: "044", account_number: NUM, business_name: "Ada Bakes", business_mobile: "08012345678", business_email: BIZ_EMAIL, country: "NG", split_type: "flat", split_value: 0 });
    assert.equal(tables.business_payout_accounts.length, 1); assert.equal(tables.business_payout_accounts[0].flutterwave_subaccount_id, RS);
    assert.equal(tables.business_delivery_settings[0].flutterwave_subaccount_id, RS);
    assert.equal(JSON.stringify(tables).includes(NUM), false, "the full account number must never be stored");
    const g = await (await route.GET()).json() as any; assert.deepEqual(g.account, { user_id: "owner", bank_code: "044", bank_name: "Access Bank", account_name: "ADA OBI", account_last4: "0031", flutterwave_subaccount_id: RS });
  });

  await t("INVALID account number (not 10 digits): rejected before Flutterwave is asked anything", async () => {
    fresh(); const r = await post(save({ account_number: "12345" })); assert.equal(r.status, 400); assert.match(r.json.error, /10-digit/);
    assert.equal(calls.filter((c) => !c.url.endsWith("/banks/NG")).length, 0);
  });

  await t("INVALID account (Flutterwave cannot resolve it): 422 with a safe message, nothing created, failure logged with stage + http + Flutterwave message", async () => {
    fresh(); script = (c) => c.url.endsWith("/accounts/resolve") ? { status: 400, json: { status: "error", message: `Could not resolve account name. Check parameters or try again. (${NUM})`, data: null } } : happy(c);
    const r = await post(save()); assert.equal(r.status, 422); assert.match(r.json.error, /could not verify/i);
    assert.equal(subCalls().length, 0); assert.equal(tables.business_payout_accounts, undefined);
    assert.match(allLogs(), /payout_failed/); assert.match(allLogs(), /"stage":"resolve_account"/); assert.match(allLogs(), /"http":400/); assert.match(allLogs(), /Could not resolve account name/);
  });

  await t("account-check failures are classified too: 401 -> 503, Flutterwave 500 -> 502, network -> 504 (never reported as 'invalid account')", async () => {
    for (const [mk, status, kind] of [[() => ({ status: 401, json: { status: "error", message: "Invalid authorization key" } }), 503, "auth_or_permission"], [() => ({ status: 500, json: { status: "error", message: "oops" } }), 502, "flutterwave_server_error"], [() => ({ throws: true } as any), 504, "network"]] as const) {
      fresh(); script = (c) => c.url.endsWith("/accounts/resolve") ? (mk as any)() : happy(c);
      const r = await post(save()); assert.equal(r.status, status); assert.match(allLogs(), new RegExp(`"kind":"${kind}"`)); assert.match(allLogs(), /"stage":"resolve_account"/);
    }
  });

  await t("UNSUPPORTED bank (code not in Flutterwave's list): 400, Flutterwave is never asked to resolve or create", async () => {
    fresh(); const r = await post(save({ bank_code: "999" })); assert.equal(r.status, 400); assert.match(r.json.error, /Choose a bank/);
    assert.equal(calls.filter((c) => !c.url.endsWith("/banks/NG")).length, 0);
  });

  await t("account name changed between check and save: 409, nothing created", async () => {
    fresh(); const r = await post(save({ confirm_name: "SOMEONE ELSE" })); assert.equal(r.status, 409); assert.equal(subCalls().length, 0);
  });

  await t("no business phone on the profile: 422 asks for it, no subaccount call", async () => {
    fresh({ phone: null }); const r = await post(save()); assert.equal(r.status, 422); assert.match(r.json.error, /WhatsApp or phone/); assert.equal(subCalls().length, 0);
  });

  await t("EMAIL: taken from business_profiles.contact_email when available (account email is NOT used), and sent as business_email", async () => {
    fresh(); const r = await post(save()); assert.equal(r.status, 200);
    assert.equal(subCalls()[0].body.business_email, BIZ_EMAIL); assert.notEqual(subCalls()[0].body.business_email, ACCT_EMAIL);
  });

  await t("EMAIL: falls back to the signed-in account's email when the business email is missing or invalid", async () => {
    for (const bizEmail of [null, "", "   ", "not-an-email"]) {
      fresh({ bizEmail }); const r = await post(save()); assert.equal(r.status, 200, `bizEmail=${JSON.stringify(bizEmail)}`);
      assert.equal(subCalls().length, 1); assert.equal(subCalls()[0].body.business_email, ACCT_EMAIL);
    }
  });

  await t("EMAIL: no usable email anywhere -> 422 asking for a valid business email; Flutterwave is never asked to create anything; nothing saved or invented", async () => {
    for (const [bizEmail, acctEmail] of [[null, null], ["bad", ""], ["", "also bad"]] as const) {
      fresh({ bizEmail, acctEmail }); const r = await post(save()); assert.equal(r.status, 422); assert.match(r.json.error, /valid contact email/);
      assert.equal(subCalls().length, 0); assert.equal(tables.business_payout_accounts, undefined);
    }
  });

  await t("EMAIL: regression for the production error - when Flutterwave answers 400 'business_email is required' it is a classified validation failure (422), logged with stage/kind/http/message", async () => {
    fresh(); script = (c) => c.url.endsWith("/subaccounts") && c.method === "POST" ? { status: 400, json: { status: "error", message: "business_email is required", data: null } } : happy(c);
    const r = await post(save()); assert.equal(r.status, 422);
    const l = allLogs(); assert.match(l, /"stage":"create_subaccount"/); assert.match(l, /"kind":"validation"/); assert.match(l, /"http":400/); assert.match(l, /"flwStatus":"error"/); assert.match(l, /business_email is required/); assert.match(l, /"emailSource":"business_profile"/);
  });

  await t("FLUTTERWAVE REJECTS the create (400): 422 validation (not 502), safe message, and the log carries stage, http, Flutterwave message - with digits masked and no secrets", async () => {
    fresh(); script = (c) => c.url.endsWith("/subaccounts") ? { status: 400, json: { status: "error", message: `Invalid business_mobile for account ${NUM} / ${BIZ_EMAIL}`, data: null } } : happy(c);
    const r = await post(save()); assert.equal(r.status, 422); assert.match(r.json.error, /rejected the payout details/);
    const l = allLogs(); assert.match(l, /"stage":"create_subaccount"/); assert.match(l, /"kind":"validation"/); assert.match(l, /"http":400/); assert.match(l, /Invalid business_mobile/);
    assert.equal(l.includes(BIZ_EMAIL), false, "email in log"); assert.equal(l.includes(ACCT_EMAIL), false, "email in log");
    assert.equal(l.includes(NUM), false, "full account number in log"); assert.equal(l.includes("SECRETSECRET"), false, "secret key in log"); assert.equal(l.includes("08012345678"), false, "phone in log");
    assert.equal(tables.business_payout_accounts, undefined, "nothing saved when Flutterwave failed");
  });

  await t("FLUTTERWAVE 401/403 (bad/rotated key or no permission): 503 support message, logged as auth_or_permission", async () => {
    fresh(); script = (c) => c.url.endsWith("/subaccounts") ? { status: 401, json: { status: "error", message: "Invalid authorization key" } } : happy(c);
    const r = await post(save()); assert.equal(r.status, 503); assert.match(r.json.error, /contact My Corner support/); assert.match(allLogs(), /"kind":"auth_or_permission"/); assert.match(allLogs(), /"http":401/); assert.match(allLogs(), /Invalid authorization key/);
    fresh(); script = (c) => c.url.endsWith("/subaccounts") ? { status: 403, json: { status: "error", message: "Forbidden" } } : happy(c);
    assert.equal((await post(save())).status, 503); assert.match(allLogs(), /"http":403/);
  });

  await t("FLUTTERWAVE 500 -> 502, rate limit -> 503, NETWORK failure -> 504 (each logged with its kind)", async () => {
    fresh(); script = (c) => c.url.endsWith("/subaccounts") ? { status: 500, json: { status: "error", message: "Internal error" } } : happy(c);
    let r = await post(save()); assert.equal(r.status, 502); assert.match(r.json.error, /having trouble/); assert.match(allLogs(), /"kind":"flutterwave_server_error"/); assert.match(allLogs(), /"http":500/);
    fresh(); script = (c) => c.url.endsWith("/subaccounts") ? { status: 429, json: { status: "error", message: "Too many requests" } } : happy(c);
    r = await post(save()); assert.equal(r.status, 503); assert.match(allLogs(), /"kind":"rate_limited"/);
    fresh(); script = (c) => c.url.endsWith("/subaccounts") ? { throws: true } : happy(c);
    r = await post(save()); assert.equal(r.status, 504); assert.match(r.json.error, /could not reach Flutterwave/); assert.match(allLogs(), /"kind":"network"/); assert.match(allLogs(), /"http":0/); assert.match(allLogs(), /"netError":"TypeError: fetch failed"/);
  });

  await t("Flutterwave says success but the response has no usable RS_ id: not saved, logged as a response problem", async () => {
    fresh(); script = (c) => c.url.endsWith("/subaccounts") ? { json: { status: "success", message: "Subaccount created", data: { id: 5 } } } : happy(c);
    const r = await post(save()); assert.equal(r.status, 502); assert.match(allLogs(), /"stage":"create_subaccount_response"/); assert.equal(tables.business_payout_accounts, undefined);
  });

  await t("DUPLICATE at Flutterwave ('already exists', e.g. retry after a failed database save): the existing subaccount is found (GET /v3/subaccounts?account_bank&account_number) and reused", async () => {
    fresh(); script = (c) => {
      if (c.url.endsWith("/subaccounts") && c.method === "POST") return { status: 400, json: { status: "error", message: "A subaccount with the account number and bank already exists", data: null } };
      if (c.url.includes("/subaccounts?")) return { json: { status: "success", data: [{ account_number: "0000000000", account_bank: "044", subaccount_id: "RS_OTHER" }, { account_number: NUM, account_bank: "044", subaccount_id: RS }] } };
      return happy(c);
    };
    const r = await post(save()); assert.equal(r.status, 200);
    const g = calls.find((c) => c.url.includes("/subaccounts?"))!; assert.equal(g.method, "GET"); assert.match(g.url, /account_bank=044/); assert.match(g.url, new RegExp(`account_number=${NUM}`));
    assert.equal(tables.business_payout_accounts[0].flutterwave_subaccount_id, RS);
  });

  await t("DUPLICATE but the existing subaccount cannot be found: safe 409, logged as find_existing_subaccount", async () => {
    fresh(); script = (c) => c.url.endsWith("/subaccounts") && c.method === "POST" ? { status: 400, json: { status: "error", message: "A subaccount with the account number and bank already exists" } } : c.url.includes("/subaccounts?") ? { json: { status: "success", data: [] } } : happy(c);
    const r = await post(save()); assert.equal(r.status, 409); assert.match(r.json.error, /already registered with Flutterwave/); assert.match(allLogs(), /"stage":"find_existing_subaccount"/); assert.equal(tables.business_payout_accounts, undefined);
  });

  await t("DUPLICATE PAYOUT ACCOUNT across businesses: the same bank account already linked to another owner is refused (409) and nothing is overwritten", async () => {
    fresh({ id: "second" }); tables.business_payout_accounts = [{ user_id: "first", flutterwave_subaccount_id: RS, account_last4: "0031" }];
    const r = await post(save()); assert.equal(r.status, 409); assert.match(r.json.error, /already linked/);
    assert.equal(tables.business_payout_accounts.length, 1); assert.equal(tables.business_payout_accounts[0].user_id, "first"); assert.equal(tables.business_delivery_settings, undefined);
  });

  await t("SAME owner saving the same account twice: one row, no error (idempotent), and changing to a different account replaces the row", async () => {
    fresh({ id: "same" }); assert.equal((await post(save())).status, 200); assert.equal((await post(save())).status, 200);
    assert.equal(tables.business_payout_accounts.length, 1); assert.equal(tables.business_delivery_settings.length, 1);
    script = (c) => c.url.endsWith("/subaccounts") && c.method === "POST" ? { json: { status: "success", data: { id: 78, subaccount_id: "RS_NEWONE999" } } } : happy(c);
    assert.equal((await post(save({ bank_code: "058", account_number: "0123456789", confirm_name: "ADA OBI" }))).status, 200);
    assert.equal(tables.business_payout_accounts.length, 1); assert.equal(tables.business_payout_accounts[0].flutterwave_subaccount_id, "RS_NEWONE999"); assert.equal(tables.business_payout_accounts[0].account_last4, "6789");
  });

  await t("SUPABASE write fails: 500 safe message, and the log carries stage + Postgres code + message (no account number)", async () => {
    fresh(); dbError.business_payout_accounts = { code: "42501", message: `permission denied for table business_payout_accounts (${NUM})` };
    const r = await post(save()); assert.equal(r.status, 500); assert.match(r.json.error, /verified but could not be saved/);
    const l = allLogs(); assert.match(l, /"stage":"save_payout_account"/); assert.match(l, /"pgCode":"42501"/); assert.match(l, /permission denied/); assert.equal(l.includes(NUM), false);
  });

  await t("unique violation (23505) on save: clear 409 instead of a generic database failure", async () => {
    fresh(); dbError.business_payout_accounts = { code: "23505", message: "duplicate key value violates unique constraint" };
    const r = await post(save()); assert.equal(r.status, 409); assert.match(allLogs(), /"pgCode":"23505"/);
  });

  await t("auth/plan guards unchanged: signed-out 401, plan without online payments 403", async () => {
    fresh(); user = null; assert.equal((await post(save())).status, 401);
    fresh(); entitled = false; assert.equal((await post(save())).status, 403);
  });

  // A Flutterwave that remembers: one subaccount per bank account, "already exists" on a second create, GET finds what exists.
  const world = (existing: Record<string, string> = {}) => {
    const subs = new Map<string, string>(Object.entries(existing)); let k = 0;
    script = (c) => {
      if (c.url.endsWith("/subaccounts") && c.method === "POST") {
        const key = `${c.body.account_bank}:${c.body.account_number}`;
        if (subs.has(key)) return { status: 400, json: { status: "error", message: "A subaccount with the account number and bank already exists", data: null } };
        const id = `RS_WORLD${++k}`; subs.set(key, id); return { json: { status: "success", message: "Subaccount created", data: { id: 100 + k, subaccount_id: id } } };
      }
      if (c.url.includes("/subaccounts?")) {
        const u = new URL(c.url); const bank = u.searchParams.get("account_bank"), num = u.searchParams.get("account_number"); const id = subs.get(`${bank}:${num}`);
        return { json: { status: "success", data: id ? [{ account_number: num, account_bank: bank, subaccount_id: id }] : [] } };
      }
      return happy(c);
    };
    return subs;
  };
  const OTHER = { bank_code: "058", account_number: "0123456789" };
  const live = (tbl: string, uid: string): Row => (tables[tbl] ?? []).find((r) => r.user_id === uid) as Row;

  await t("COLUMN MAPPING: the stored id is Flutterwave's data.subaccount_id (RS_...), never the numeric data.id, in flutterwave_subaccount_id on BOTH tables, and the row satisfies payout_has_a_subaccount", async () => {
    fresh({ id: "map" }); const r = await post(save()); assert.equal(r.status, 200);
    const p = live("business_payout_accounts", "map"), d = live("business_delivery_settings", "map");
    assert.equal(p.flutterwave_subaccount_id, RS); assert.notEqual(p.flutterwave_subaccount_id, "77"); assert.match(p.flutterwave_subaccount_id, /^RS_[A-Za-z0-9]+$/);
    assert.equal(d.flutterwave_subaccount_id, RS); assert.equal("flw_subaccount_id" in p || "flw_subaccount_id" in d, false, "the legacy column name must not be written");
  });

  await t("RETRY after a failed save: the first attempt creates the subaccount, the database refuses (23514), NOTHING is saved (payout or delivery settings); the retry reuses the same subaccount (no second create) and saves", async () => {
    fresh({ id: "retry" }); const subs = world();
    dbError.business_payout_accounts = { code: "23514", message: 'new row for relation "business_payout_accounts" violates check constraint "payout_has_a_subaccount"' };
    let r = await post(save()); assert.equal(r.status, 500); assert.match(r.json.error, /could not be saved/);
    assert.equal((tables.business_payout_accounts ?? []).length, 0, "no payout row after a failed save"); assert.equal((tables.business_delivery_settings ?? []).length, 0, "delivery settings must not be saved when the payout account failed");
    assert.match(allLogs(), /"pgCode":"23514"/); assert.match(allLogs(), /payout_has_a_subaccount/); assert.equal(subCalls().length, 1);
    delete dbError.business_payout_accounts;
    r = await post(save()); assert.equal(r.status, 200); assert.equal(subCalls().length, 1, "retry must reuse the subaccount, not create another"); assert.equal(subs.size, 1);
    assert.equal(live("business_payout_accounts", "retry").flutterwave_subaccount_id, "RS_WORLD1"); assert.equal(live("business_delivery_settings", "retry").flutterwave_subaccount_id, "RS_WORLD1");
  });

  await t("ATOMIC: if the delivery-settings write fails, the payout account is rolled back too (no half-saved state)", async () => {
    fresh({ id: "atomic" }); world(); dbError.business_delivery_settings = { code: "40001", message: "could not serialize access" };
    const r = await post(save()); assert.equal(r.status, 500);
    assert.equal((tables.business_payout_accounts ?? []).length, 0); assert.equal((tables.business_delivery_settings ?? []).length, 0);
  });

  await t("EXISTING payout account: an update works (both tables move to the new subaccount), and a FAILED update leaves the old payout account and delivery settings exactly as they were", async () => {
    fresh({ id: "upd" }); world(); assert.equal((await post(save())).status, 200);
    assert.equal(live("business_payout_accounts", "upd").flutterwave_subaccount_id, "RS_WORLD1");
    dbError.business_payout_accounts = { code: "XX000", message: "boom" };
    let r = await post(save(OTHER)); assert.equal(r.status, 500);
    let p = live("business_payout_accounts", "upd"); assert.equal(p.flutterwave_subaccount_id, "RS_WORLD1"); assert.equal(p.account_last4, "0031"); assert.equal(p.bank_code, "044");
    assert.equal(live("business_delivery_settings", "upd").flutterwave_subaccount_id, "RS_WORLD1", "delivery settings still point at the old, working subaccount");
    delete dbError.business_payout_accounts;
    r = await post(save(OTHER)); assert.equal(r.status, 200);
    p = live("business_payout_accounts", "upd"); assert.equal(p.flutterwave_subaccount_id, "RS_WORLD2"); assert.equal(p.account_last4, "6789"); assert.equal(p.bank_code, "058");
    assert.equal(live("business_delivery_settings", "upd").flutterwave_subaccount_id, "RS_WORLD2");
    assert.equal(tables.business_payout_accounts.length, 1); assert.equal(tables.business_delivery_settings.length, 1); assert.equal(subCalls().length, 2, "one subaccount per distinct bank account");
  });

  await t("NO DUPLICATES: saving the same account again, or switching back to an earlier one, never creates another Flutterwave subaccount", async () => {
    fresh({ id: "dup" }); world(); assert.equal((await post(save())).status, 200); assert.equal((await post(save())).status, 200);
    assert.equal((await post(save(OTHER))).status, 200); assert.equal((await post(save())).status, 200);
    assert.equal(subCalls().length, 2); assert.equal(live("business_payout_accounts", "dup").flutterwave_subaccount_id, "RS_WORLD1");
  });

  await t("EXISTING at Flutterwave (not yet visible to the first lookup): create answers 'already exists', the second lookup finds it, it is reused", async () => {
    fresh({ id: "late" }); let gets = 0;
    script = (c) => {
      if (c.url.endsWith("/subaccounts") && c.method === "POST") return { status: 400, json: { status: "error", message: "A subaccount with the account number and bank already exists" } };
      if (c.url.includes("/subaccounts?")) return { json: { status: "success", data: ++gets < 2 ? [] : [{ account_number: NUM, account_bank: "044", subaccount_id: RS }] } };
      return happy(c);
    };
    const r = await post(save()); assert.equal(r.status, 200); assert.equal(gets, 2); assert.equal(live("business_payout_accounts", "late").flutterwave_subaccount_id, RS);
  });

  await t("EXISTING at Flutterwave and found on the FIRST lookup: reused without calling create at all", async () => {
    fresh({ id: "first" }); world({ [`044:${NUM}`]: "RS_ALREADY1" });
    const r = await post(save()); assert.equal(r.status, 200); assert.equal(subCalls().length, 0); assert.equal(live("business_payout_accounts", "first").flutterwave_subaccount_id, "RS_ALREADY1");
  });

  await t("MIGRATION 022 not applied (function missing): 500 safe message, the log says which migration to apply, nothing is saved", async () => {
    fresh({ id: "nomig" }); world(); dbError.__rpc__ = { code: "PGRST202", message: "Could not find the function public.save_flw_payout_account" };
    const r = await post(save()); assert.equal(r.status, 500); assert.match(allLogs(), /apply migration 022/); assert.equal((tables.business_payout_accounts ?? []).length, 0); assert.equal((tables.business_delivery_settings ?? []).length, 0);
  });

  console.error = origErr; console.info = origInfo;
  console.log(`${pass} passed${process.exitCode ? " (with FAILURES above)" : ", 0 failed"}`);
})();
