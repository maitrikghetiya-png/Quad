import type { Metadata } from "next";
import {
  INSTITUTION_NAME,
  PLATFORM_DOMAIN,
  PLATFORM_NAME,
  PLATFORM_TAGLINE,
} from "@/lib/constants";

/**
 * Target production base URL for metadata generation.
 * Note: Domain verification and live DNS cutover occur in Phase 16.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? `https://${PLATFORM_DOMAIN}`;

export const DEFAULT_TITLE = `${PLATFORM_NAME} — ${INSTITUTION_NAME}`;
export const DEFAULT_DESCRIPTION = `${PLATFORM_TAGLINE} Centralized student opportunities, internships, and placement management platform for ${INSTITUTION_NAME}.`;

/**
 * Builds a canonical URL for a given route path.
 */
export function buildCanonicalUrl(path = "/"): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return new URL(normalized, SITE_URL).toString();
}

export const DEFAULT_METADATA: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${PLATFORM_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: PLATFORM_NAME,
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: PLATFORM_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};
