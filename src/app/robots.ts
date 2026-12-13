import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Room pages (/t/...) stay crawlable so link previews work; they carry a noindex tag instead.
// /api/og must stay allowed: X/Twitter honors robots.txt when fetching card images.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/api/og"], disallow: ["/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
