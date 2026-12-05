/* Private and transactional URLs also carry a noindex header, so they stay out of search results even if a page forgets its robots meta tag. */
const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
const PRIVATE = ["/hq", "/admin", "/api", "/order", "/login", "/signup", "/forgot-password", "/reset-password", "/onboarding"];
/** @type {import("next").NextConfig} */
export default {
  async headers() {
    return PRIVATE.flatMap((p) => [{ source: p, headers: noindex }, { source: `${p}/:path*`, headers: noindex }]);
  },
};
