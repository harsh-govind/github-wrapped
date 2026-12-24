import type { MetadataRoute } from "next";

import { CRAWL_DISALLOWED } from "@/constants";
import { absoluteUrl } from "@/lib/app-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: CRAWL_DISALLOWED },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
