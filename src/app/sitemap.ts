import type { MetadataRoute } from "next";
import { PUBLIC_NAV_ITEMS, SITE_URL } from "@/config";

/**
 * Sitemap strategy: driven centrally by PUBLIC_NAV_ITEMS for future production indexing.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_NAV_ITEMS.map((item) => ({
    url: new URL(item.href, SITE_URL).toString(),
    changeFrequency: item.href === "/" ? "weekly" : "monthly",
    priority: item.href === "/" ? 1.0 : 0.7,
  }));
}
