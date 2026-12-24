import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Merging modules puts two copies of Mediabunny, which Remotion encodes with, on the page, and
    // the two refuse each other's data.
    turbopackScopeHoisting: false,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "github.com", pathname: "/*.png" },
    ],
  },
};

export default nextConfig;
