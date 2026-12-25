import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config";

/**
 * Robots configuration: allows public pages while blocking authenticated portals and APIs.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/student/", "/admin/", "/api/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
