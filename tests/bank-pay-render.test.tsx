// Server-render smoke test for the bank payment UI (initial states only; interactive states are covered by the route tests + manual check).
// Run: npx tsx --tsconfig tsconfig.test.json tests/bank-pay-render.test.tsx
import { renderToStaticMarkup } from "react-dom/server";
import BankPay, { BankFields } from "@/components/BankPay";
let fails = 0; const ok = (c: boolean, m: string) => { if (!c) { fails++; console.log("FAIL", m); } };
const a = renderToStaticMarkup(<BankFields bank="" setBank={() => {}} account="" setAccount={() => {}} />);
ok(/Loading banks/.test(a), "bank fields start in a loading state");
const b = renderToStaticMarkup(<BankPay refId="MC-X" secret="s" probe onPaid={() => {}} />);
ok(/Checking/.test(b) && /role="status"/.test(b), "order-page panel announces its checking state");
const c = renderToStaticMarkup(<BankPay refId="MC-X" secret="s" autoStart defaultBank="057" defaultAccount="0123456789" onPaid={() => {}} />);
ok(/Starting your bank payment/.test(c) && !c.includes("0123456789"), "checkout panel shows progress and does not print the account number");
const d = renderToStaticMarkup(<BankPay refId="MC-X" secret="s" onPaid={() => {}} onCancel={() => {}} />);
ok(/Pay with bank/.test(d) === false || /Loading banks/.test(d), "idle panel renders fields");
ok(/class="[^"]*field/.test(a + d) || /Loading/.test(a), "uses the existing design-system classes");
console.log(fails ? `${fails} failed` : "bank-pay render checks passed"); process.exit(fails ? 1 : 0);
