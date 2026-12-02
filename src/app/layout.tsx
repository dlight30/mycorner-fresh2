import type { Metadata } from "next";
import "./globals.css";
import { siteUrl } from "@/lib/site-url";
/* siteUrl() throws a clear error (naming NEXT_PUBLIC_SITE_URL and the bad value) if the variable is malformed, so a bad domain setting fails the build instead of shipping. */
export const metadata: Metadata = { metadataBase: siteUrl(), title: "My Corner", description: "Your work. Your business. Your space." };
// Runs before first paint (blocking, in <head>) so the saved or device theme is applied with no flash.
const THEME_INIT = `(function(){try{var t=localStorage.getItem("mc-theme");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var r=document.documentElement;if(t==="dark")r.classList.add("dark");r.style.colorScheme=t}catch(e){}})()`;
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: THEME_INIT }} /></head><body className="font-sans"><div className="scene" aria-hidden />{children}</body></html>);
}
