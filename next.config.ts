import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

import {
  POSTHOG_ASSETS_HOST,
  POSTHOG_INGEST_HOST,
  POSTHOG_PROXY_PATH,
} from "./src/constants/analytics.constants";
import { APP_HOST, APP_ORIGIN } from "./src/constants/app.constants";
import { SECURITY_HEADERS } from "./src/constants/security.constants";

const ownAddresses = Object.values(networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter((entry) => entry.family === "IPv4" && !entry.internal)
  .map((entry) => entry.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: ownAddresses,
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  experimental: {
    turbopackScopeHoisting: false,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "github.com", pathname: "/*.png" },
    ],
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          { type: "host", value: APP_HOST },
          { type: "header", key: "x-forwarded-proto", value: "http" },
        ],
        destination: `${APP_ORIGIN}/:path*`,
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: `${POSTHOG_PROXY_PATH}/static/:path*`,
        destination: `${POSTHOG_ASSETS_HOST}/static/:path*`,
      },
      {
        source: `${POSTHOG_PROXY_PATH}/array/:path*`,
        destination: `${POSTHOG_ASSETS_HOST}/array/:path*`,
      },
      {
        source: `${POSTHOG_PROXY_PATH}/:path*`,
        destination: `${POSTHOG_INGEST_HOST}/:path*`,
      },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
};

export default nextConfig;
