import type { Config } from "tailwindcss";
const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { ink: "rgb(var(--c-ink) / <alpha-value>)", mist: "rgb(var(--c-mist) / <alpha-value>)", frost: "rgb(var(--c-frost) / <alpha-value>)", steel: "rgb(var(--c-steel) / <alpha-value>)" },
    boxShadow: { glass: "var(--shadow-glass)" },
    fontFamily: { sans: ["ui-sans-serif", "system-ui", "Segoe UI", "Helvetica Neue", "sans-serif"] },
  } },
  plugins: [],
};
export default config;
