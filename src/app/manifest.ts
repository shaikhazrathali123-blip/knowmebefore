import type { MetadataRoute } from "next";

/** Lets people add the app to their phone's Home Screen. iPhones need this for notifications. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Know Me First", short_name: "Know Me First", description: "A dating app where people meet your interests before your face.", id: "/", start_url: "/discover", display: "standalone", background_color: "#fff8ec", theme_color: "#fff8ec",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}
