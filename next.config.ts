import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

/** This computer's own Wi-Fi addresses, so `pnpm dev` also works from a phone on the same network. */
const ownAddresses = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter((entry) => entry.family === "IPv4" && !entry.internal)
  .map((entry) => entry.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: ownAddresses,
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
