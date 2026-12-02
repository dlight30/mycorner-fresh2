// Unit checks for the shared Pay with Bank rules (validation + Paystack status mapping). Run: npx tsx tests/bank-pay.test.ts
import assert from "node:assert/strict";
import { checkSubmit, cleanAccount, isLive, stageOf, validAccount, validBankCode } from "../src/lib/bank-pay";
assert.equal(validAccount("0123456789"), true); assert.equal(validAccount("0123 456 789"), true); assert.equal(validAccount("0123-456-789"), true);
for (const bad of ["", "123456789", "01234567890", "01234abc89", "0123456789 1"]) assert.equal(validAccount(bad), false, bad);
assert.equal(cleanAccount(" 0123 456-789 "), "0123456789");
assert.equal(validBankCode("057"), true); assert.equal(validBankCode("50211"), true); for (const bad of ["", "a", "../x", "057;drop", 57, null]) assert.equal(validBankCode(bad as any), false);
const map: Record<string, string> = { success: "success", pending: "pending", processing: "pending", ongoing: "pending", queued: "pending", send_otp: "otp", send_pin: "pin", send_birthday: "birthday", send_phone: "phone", open_url: "open_url", failed: "failed", abandoned: "failed", reversed: "failed", timeout: "timeout", "": "unknown", whatever: "unknown" };
for (const [k, v] of Object.entries(map)) assert.equal(stageOf(k), v, k); assert.equal(stageOf(undefined), "unknown"); assert.equal(stageOf("SEND_OTP"), "otp");
assert.equal(isLive("otp"), true); assert.equal(isLive("pending"), true); assert.equal(isLive("unknown"), true); for (const s of ["success", "failed", "timeout"] as const) assert.equal(isLive(s), false, s);
assert.equal(checkSubmit("otp", "123456"), ""); assert.notEqual(checkSubmit("otp", "12"), ""); assert.notEqual(checkSubmit("otp", "12 34"), ""); assert.notEqual(checkSubmit("otp", "<script>"), "");
assert.equal(checkSubmit("pin", "1234"), ""); assert.notEqual(checkSubmit("pin", "123"), ""); assert.notEqual(checkSubmit("pin", "12345"), "");
assert.equal(checkSubmit("birthday", "1990-05-17"), ""); for (const b of ["2999-01-01", "1990-02-31", "17/05/1990", "1800-01-01"]) assert.notEqual(checkSubmit("birthday", b), "", b);
assert.equal(checkSubmit("phone", "08012345678"), ""); assert.equal(checkSubmit("phone", "+234 801 234 5678"), ""); assert.notEqual(checkSubmit("phone", "12"), "");
console.log("bank-pay unit checks passed");
