import Script from "next/script";
import type { Metadata } from "next";
import "./globals.css";
import { siteUrl } from "@/lib/site-url";
import { GTM_ID } from "@/lib/analytics";
import { DEFAULT_OG, SITE_NAME } from "@/lib/seo";
import AuthEventBridge from "@/components/AuthEventBridge";
const DESCRIPTION = "Create a professional portfolio or online business page. Showcase your work, display products, receive orders and share everything through one link.";
/* Defaults for any page that sets none of its own. Pages with their own openGraph replace this object entirely (see pageMeta in lib/seo.ts), and canonical URLs are set per page, never here.
 * Google Search Console: set GOOGLE_SITE_VERIFICATION (the token only, not the whole tag) in the hosting environment to emit the verification meta tag. */
/* siteUrl() throws a clear error (naming NEXT_PUBLIC_SITE_URL and the bad value) if the variable is malformed, so a bad domain setting fails the build instead of shipping. */
export const metadata: Metadata = {
  metadataBase: siteUrl(), title: SITE_NAME, description: DESCRIPTION, applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_NG", title: SITE_NAME, description: DESCRIPTION, images: [DEFAULT_OG] },
  twitter: { card: "summary", title: SITE_NAME, description: DESCRIPTION, images: [DEFAULT_OG.url] },
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
};
// Runs before first paint (blocking, in <head>) so the saved or device theme is applied with no flash.
const THEME_INIT = `(function(){try{var t=localStorage.getItem("mc-theme");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var r=document.documentElement;if(t==="dark")r.classList.add("dark");r.style.colorScheme=t}catch(e){}})()`;
export default function RootLayout({ children }: { children: React.ReactNode }) {
  
return (
  <html lang="en" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
    </head>
    <body className="font-sans">
      <noscript><iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" /></noscript>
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
            })(window,document,'script','dataLayer','${GTM_ID}');
          `,
        }}
      />
      <div className="scene" aria-hidden />
      <AuthEventBridge />
      {children}
    </body>
  </html>
);

}
