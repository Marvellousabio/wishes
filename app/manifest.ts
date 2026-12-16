import type { MetadataRoute } from "next";

/** Lets people add the site to their home screen — on iPhone that's required for scheduled reminders. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Send a Wish",
    short_name: "Wishes",
    description: "Personal birthday, Christmas and New Year wishes with photos, videos and music.",
    start_url: "/",
    display: "standalone",
    background_color: "#140517",
    theme_color: "#140517",
    icons: [
      { src: "/pwa-icon?s=192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon?s=512", sizes: "512x512", type: "image/png" },
    ],
  };
}
