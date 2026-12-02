import { flwSecret } from "./config";

export type FlwResult = { ok: boolean; json: any; http: number };
const BASE = "https://api.flutterwave.com/v3";

/** One place that talks to Flutterwave. Secret key is read here and nowhere else; it is never logged or returned. */
export async function flwCall(path: string, init?: RequestInit): Promise<FlwResult> {
  try {
    const res = await fetch(`${BASE}${path}`, { ...init, headers: { Authorization: `Bearer ${flwSecret()}`, "Content-Type": "application/json" }, cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok && json?.status === "success", json, http: res.status };
  } catch {
    return { ok: false, json: {}, http: 0 };
  }
}
export const post = (path: string, body: unknown) => flwCall(path, { method: "POST", body: JSON.stringify(body) });
export const put = (path: string, body: unknown) => flwCall(path, { method: "PUT", body: JSON.stringify(body) });

/** Flutterwave amounts are major units (naira) as numbers; our database uses kobo integers. */
export const toKobo = (naira: unknown) => Math.round(Number(naira) * 100);
export const toNaira = (kobo: number) => Math.round(kobo) / 100;
export const clip = (m: unknown, fallback: string) => (typeof m === "string" && m.trim() ? m.trim().slice(0, 200) : fallback);
