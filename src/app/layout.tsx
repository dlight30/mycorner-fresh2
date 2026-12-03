import Script from "next/script";
import type { Metadata } from "next";
import "./globals.css";
import { siteUrl } from "@/lib/site-url";
/* siteUrl() throws a clear error (naming NEXT_PUBLIC_SITE_URL and the bad value) if the variable is malformed, so a bad domain setting fails the build instead of shipping. */
export const metadata: Metadata = { metadataBase: siteUrl(), title: "My Corner", description: "Your work. Your business. Your space." };
// Runs before first paint (blocking, in <head>) so the saved or device theme is applied with no flash.
const THEME_INIT = `(function(){try{var t=localStorage.getItem("mc-theme");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var r=document.documentElement;if(t==="dark")r.classList.add("dark");r.style.colorScheme=t}catch(e){}})()`;
export default function RootLayout({ children }: { children: React.ReactNode }) {
  
return (
  <html lang="en" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
    </head>
    <body className="font-sans">
      <Script
        id="google-tag-manager"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;
            f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-KV9PSQQG');
          `,
        }}
      />
      <div className="scene" aria-hidden />
      {children}
    </body>
  </html>
);

}
