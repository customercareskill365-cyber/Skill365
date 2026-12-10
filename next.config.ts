import type { NextConfig } from "next";

/** Sent with every page and API answer. */
const securityHeaders = [
  // Browsers only ever use HTTPS for this site after the first visit.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  // Other websites can't show this site inside a frame (stops clickjacking).
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  // Browsers must trust the file type the server states.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites see only the domain a visitor came from, never full page addresses.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The site never needs the camera, microphone or location.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework in an X-Powered-By header.
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
