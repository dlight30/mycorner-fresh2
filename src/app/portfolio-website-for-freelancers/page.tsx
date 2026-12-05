import LandingPageView, { landingMetadata } from "@/components/seo/LandingPageView";
/** Public marketing page: no per-visitor content, so it is built once and refreshed hourly. */
export const revalidate = 3600;
const SLUG = "portfolio-website-for-freelancers";
export const metadata = landingMetadata(SLUG);
export default function Page() { return <LandingPageView slug={SLUG} />; }
