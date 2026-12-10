import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

function productPath(kind: string, slug: string): string {
  if (kind === "BUNDLE") return `/products/bundles/${slug}`;
  if (kind === "PROMPT_LIBRARY") return `/products/prompts/${slug}`;
  return `/products/templates/${slug}`;
}

/** Lists the public pages so search engines can find them (served at /sitemap.xml). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await getSiteUrl();
  const pages: MetadataRoute.Sitemap = ["/", "/courses", "/contact", "/privacy", "/terms", "/refund-policy", "/delivery-policy"].map((path) => ({
    url: `${base}${path}`,
  }));

  try {
    const [courses, products, webinars] = await Promise.all([
      prisma.course.findMany({ where: { published: true }, select: { slug: true } }),
      prisma.product.findMany({ where: { published: true }, select: { slug: true, kind: true } }),
      prisma.webinar.findMany({ where: { published: true }, select: { slug: true } }),
    ]);
    for (const c of courses) pages.push({ url: `${base}/courses/${c.slug}` });
    for (const p of products) pages.push({ url: `${base}${productPath(p.kind, p.slug)}` });
    for (const w of webinars) pages.push({ url: `${base}/webinars/${w.slug}` });
  } catch {
    // If the database is unavailable, still list the fixed pages.
  }
  return pages;
}
