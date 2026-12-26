import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root: import.meta.dirname },
  async redirects() {
    return [{ source: "/closed", destination: "/discover", permanent: false }]; // a page from before, still open on some phones
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        // Pages may talk only to our own server. This also stops MediaPipe sending its usage log to Google.
        { key: "Content-Security-Policy", value: "connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
        { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=()" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    }, {
      source: "/mediapipe/:path*", // the version is in the path, so phones can keep these files
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    }];
  },
};
export default config;
