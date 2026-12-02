import type { CSSProperties } from "react";

/** Ready-made brand styles plus three overrides (accent, type, corners). Stored on business_profiles.brand as { style, accent, font, radius }. */
export type BrandFont = "sans" | "serif" | "display";
export type BrandRadius = "sharp" | "soft" | "round";
export type Brand = { style?: string; accent?: string; font?: BrandFont; radius?: BrandRadius };
export type BrandStyle = { id: string; name: string; text: string; bg: string; surface: string; ink: string; muted: string; line: string; accent: string; dark: boolean; font: BrandFont; radius: BrandRadius };

export const BRAND_STYLES: BrandStyle[] = [
  { id: "ember", name: "Ember", text: "Warm cream and terracotta", bg: "#fbf3ea", surface: "#fffaf4", ink: "#2a1a12", muted: "#7a6558", line: "#e6d5c3", accent: "#c2410c", dark: false, font: "serif", radius: "soft" },
  { id: "noir", name: "Noir", text: "Black with antique gold", bg: "#0e0e0f", surface: "#17171a", ink: "#f4efe6", muted: "#a39d90", line: "#2a2a2e", accent: "#d4af37", dark: true, font: "serif", radius: "sharp" },
  { id: "sage", name: "Sage", text: "Soft botanical green", bg: "#f2f5ee", surface: "#fbfcf8", ink: "#1f2a1f", muted: "#5f6f5c", line: "#d8e0cf", accent: "#3f6b45", dark: false, font: "sans", radius: "round" },
  { id: "ocean", name: "Ocean", text: "Clean white and deep teal", bg: "#eef5f8", surface: "#ffffff", ink: "#0b2533", muted: "#4d6a78", line: "#cfe0e8", accent: "#0e7490", dark: false, font: "sans", radius: "soft" },
  { id: "blush", name: "Blush", text: "Rose, plum and soft light", bg: "#fbf1f3", surface: "#fffafb", ink: "#3a1c2b", muted: "#8a6575", line: "#f0d6dd", accent: "#be3a6b", dark: false, font: "display", radius: "round" },
  { id: "midnight", name: "Midnight", text: "Deep navy with electric blue", bg: "#0b1020", surface: "#131a30", ink: "#e8ecf8", muted: "#97a3c4", line: "#232c4a", accent: "#6d8cff", dark: true, font: "sans", radius: "soft" },
  { id: "sand", name: "Sand", text: "Earthy neutrals and bronze", bg: "#f4efe6", surface: "#faf7f1", ink: "#25211b", muted: "#766d5f", line: "#ded5c4", accent: "#8b6b3d", dark: false, font: "serif", radius: "sharp" },
  { id: "mono", name: "Mono", text: "Stark black and white", bg: "#ffffff", surface: "#f5f5f5", ink: "#0a0a0a", muted: "#666666", line: "#dcdcdc", accent: "#0a0a0a", dark: false, font: "display", radius: "sharp" },
];
export const FONT_LABEL: Record<BrandFont, string> = { sans: "Clean sans", serif: "Classic serif", display: "Modern geometric" };
export const RADIUS_LABEL: Record<BrandRadius, string> = { sharp: "Sharp", soft: "Soft", round: "Round" };
const STACK: Record<BrandFont, string> = {
  sans: 'ui-sans-serif, system-ui, "Segoe UI", "Helvetica Neue", sans-serif',
  serif: 'ui-serif, "Iowan Old Style", "Palatino Linotype", Georgia, serif',
  display: '"Avenir Next", "Century Gothic", "Trebuchet MS", ui-sans-serif, system-ui, sans-serif',
};
const R: Record<BrandRadius, [string, string]> = { sharp: ["0px", "0px"], soft: ["16px", "8px"], round: ["32px", "18px"] };
export const HEX = /^#[0-9a-fA-F]{6}$/;

/** Anything that reaches CSS goes through here: only known ids and strict hex values survive, so stored or URL-supplied values can never inject styles. */
export function cleanBrand(v: unknown): Brand {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>; const b: Brand = {};
  if (typeof o.style === "string" && BRAND_STYLES.some((s) => s.id === o.style)) b.style = o.style;
  if (typeof o.accent === "string" && HEX.test(o.accent)) b.accent = o.accent.toLowerCase();
  if (o.font === "sans" || o.font === "serif" || o.font === "display") b.font = o.font;
  if (o.radius === "sharp" || o.radius === "soft" || o.radius === "round") b.radius = o.radius;
  return b;
}
export const styleOf = (id: string | undefined, fallback: string) => BRAND_STYLES.find((s) => s.id === id) ?? BRAND_STYLES.find((s) => s.id === fallback)!;
const lum = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Black or white, whichever reads better on the colour. */
export const onColour = (hex: string) => (lum(hex) > 0.4 ? "#111111" : "#ffffff");

export function resolveBrand(fallbackStyle: string, raw: unknown): { vars: CSSProperties; dark: boolean; style: BrandStyle } {
  const b = cleanBrand(raw); const s = styleOf(b.style, fallbackStyle); const accent = b.accent ?? s.accent; const [r, rs] = R[b.radius ?? s.radius];
  const vars = { "--bg": s.bg, "--surface": s.surface, "--ink": s.ink, "--muted": s.muted, "--line": s.line, "--accent": accent, "--on-accent": onColour(accent), "--r": r, "--r-sm": rs, "--ff": STACK[b.font ?? s.font] } as CSSProperties;
  return { vars, dark: s.dark, style: s };
}
