import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

/** Served at /robots.txt: lets search engines in, keeps private areas out. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/trainer", "/dashboard", "/account", "/checkout", "/learn/", "/preview/", "/reset-password"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
