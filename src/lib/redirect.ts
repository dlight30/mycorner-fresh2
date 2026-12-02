/** Accepts only a same-site path ("/hq/billing"), never "//evil.com", "/\evil.com" or a full URL, so a crafted link cannot bounce someone to another site. */
export function safeNext(v: string | null | undefined): string | null {
  if (!v || !v.startsWith("/") || v.startsWith("//") || v.includes("\\") || /[\r\n]/.test(v)) return null;
  return v;
}
