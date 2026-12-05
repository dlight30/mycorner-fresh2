import type { Metadata } from "next";
export const SITE_NAME = "My Corner";
/** The only share image My Corner has of its own today (public/icon-512.png). Replace with a 1200x630 card when one is designed; the rest of the code does not change. */
export const DEFAULT_OG = { url: "/icon-512.png", width: 512, height: 512, alt: "My Corner logo" };
export const NOINDEX: NonNullable<Metadata["robots"]> = { index: false, follow: false };

/** Complete metadata for a public marketing page. `path` is same-site ("/pricing"); it resolves against metadataBase (NEXT_PUBLIC_SITE_URL, https://mycorner.sbs).
 *  A page's own openGraph replaces the layout's wholesale in Next, so everything an OG/Twitter card needs is set here in one place. */
export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title, description, alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, type: "website", locale: "en_NG", images: [DEFAULT_OG] },
    twitter: { card: "summary", title, description, images: [DEFAULT_OG.url] },
  };
}

/** Serialises structured data for a <script type="application/ld+json"> tag. "<" is escaped so content can never close the tag early. */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
