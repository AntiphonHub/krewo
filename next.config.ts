import type { NextConfig } from "next";
import { r2Endpoint } from "./app/store/r2-endpoint";

const formDestinations = ["'self'", "https://app.abacatepay.com", r2Endpoint()].filter(Boolean).join(" ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: { agentFeedback: true },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin" },
          { key: "Content-Security-Policy", value: `base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action ${formDestinations}` },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/pedido/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
