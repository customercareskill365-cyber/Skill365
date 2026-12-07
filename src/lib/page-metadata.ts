import type { Metadata } from "next";
import { prisma } from "./prisma";
import { getSiteSettings } from "./site-settings";

function shorten(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

function build(siteName: string, title: string, description: string, image?: string | null): Metadata {
  return {
    title: `${title} — ${siteName}`,
    description: shorten(description),
    openGraph: {
      title,
      description: shorten(description),
      siteName,
      type: "website",
      ...(image ? { images: [{ url: image }] } : {}),
    },
    twitter: { card: image ? "summary_large_image" : "summary", title },
  };
}

/** Title, description and share preview for a product, course or webinar page. */
export async function catalogMetadata(
  kind: "product" | "course" | "webinar",
  slug: string
): Promise<Metadata> {
  const { branding } = await getSiteSettings();
  const siteName = branding.siteName;
  try {
    if (kind === "product") {
      const p = await prisma.product.findUnique({ where: { slug } });
      if (p) return build(siteName, p.title, p.description, p.imageUrl);
    } else if (kind === "course") {
      const c = await prisma.course.findUnique({ where: { slug } });
      if (c) return build(siteName, c.title, c.description, c.imageUrl);
    } else {
      const w = await prisma.webinar.findUnique({ where: { slug } });
      if (w) return build(siteName, w.title, w.description, null);
    }
  } catch {
    // Fall back to the site-wide title below.
  }
  return { title: siteName };
}
