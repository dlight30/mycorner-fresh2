import type { MetadataRoute } from "next";
/** Served at /manifest.webmanifest: the name and icons used when someone adds My Corner to their phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "My Corner", short_name: "My Corner", description: "Your work. Your business. Your space.",
    start_url: "/", display: "standalone", background_color: "#182536", theme_color: "#182536",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  };
}
