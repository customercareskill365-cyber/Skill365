import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { branding, appearance } = await getSiteSettings();
  return {
    name: branding.tagline ? `${branding.siteName} — ${branding.tagline}` : branding.siteName,
    short_name: branding.siteName.slice(0, 24),
    description: branding.footerAbout,
    start_url: "/",
    display: "standalone",
    background_color: appearance.light.background,
    theme_color: appearance.light.primary,
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
