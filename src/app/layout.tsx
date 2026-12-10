import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { SiteSettingsProvider } from "@/components/providers/SiteSettingsProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { PwaManager } from "@/components/pwa/PwaManager";
import { getSiteSettings } from "@/lib/site-settings";
import { getSiteUrl } from "@/lib/site-url";
import { LiveSectionsProvider } from "@/components/providers/LiveSectionsProvider";
import { prisma } from "@/lib/prisma";
import { buildThemeCss, googleFontsHref } from "@/lib/site-settings-schema";

// Every page reads the Admin's live branding/theme settings.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { branding, homepage } = await getSiteSettings();
  const favicon = branding.faviconUrl || branding.logoUrl;
  const title = branding.tagline ? `${branding.siteName} — ${branding.tagline}` : branding.siteName;
  const hero = homepage.sections.find((s) => s.type === "hero");
  const heroImage = typeof hero?.data?.imageUrl === "string" && hero.data.imageUrl ? hero.data.imageUrl : "/images/hero-learning.jpg";
  return {
    // Makes share-preview images full web addresses, as WhatsApp and LinkedIn need.
    metadataBase: new URL(await getSiteUrl()),
    title,
    description: branding.footerAbout,
    openGraph: {
      title,
      description: branding.footerAbout,
      siteName: branding.siteName,
      type: "website",
      locale: "en_IN",
      images: [{ url: heroImage }],
    },
    twitter: { card: "summary_large_image", title, description: branding.footerAbout },
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: branding.siteName,
    },
    icons: favicon
      ? { icon: [{ url: favicon }], apple: [{ url: favicon }] }
      : {
          icon: [
            { url: "/icons/icon.svg", type: "image/svg+xml" },
            { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          ],
          apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
        },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const { appearance } = await getSiteSettings();
  return {
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: appearance.light.primary },
      { media: "(prefers-color-scheme: dark)", color: appearance.dark.background },
    ],
    width: "device-width",
    initialScale: 1,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const { appearance, customer } = settings;
  const emptySections = await findEmptySections(settings.homepage.sections);
  // Visitors' own light/dark choice wins only while the theme switch is offered.
  const themeScript = `(function(){try{var d=${JSON.stringify(appearance.defaultTheme)};var s=${
    customer.showThemeToggle ? "localStorage.getItem('skill365_theme')" : "null"
  };var dark=s?s==='dark':(d==='dark'||(d==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches));if(dark){document.documentElement.classList.add('dark');}}catch(e){}})();`;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Wix+Madefor+Display:wght@600;700&family=Instrument+Sans:wght@400;500;600;700&family=Source+Code+Pro:wght@400;500;600&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
        <link rel="stylesheet" href={googleFontsHref(appearance)} />
        <style id="site-theme" dangerouslySetInnerHTML={{ __html: buildThemeCss(appearance) }} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col">
        <SiteSettingsProvider initial={settings}>
          <LiveSectionsProvider emptySections={emptySections}>
          <AppProviders>
            <PwaManager />
            <AnnouncementBar />
            <SiteHeader />
            <CartDrawer />
            <main className="flex-1 flex flex-col">{children}</main>
            <SiteFooter />
            <MobileBottomNav />
          </AppProviders>
          </LiveSectionsProvider>
        </SiteSettingsProvider>
      </body>
    </html>
  );
}

/**
 * Home-page sections that show nothing (switched off in Admin, or with nothing
 * published in them), so menus can leave out links that would go nowhere.
 */
async function findEmptySections(
  sections: { id: string; type: string; visible: boolean }[]
): Promise<string[]> {
  try {
    const [courses, products, webinars] = await Promise.all([
      prisma.course.count({ where: { published: true } }),
      prisma.product.count({ where: { published: true } }),
      prisma.webinar.count({ where: { published: true } }),
    ]);
    const counts: Record<string, number> = { courses, products, webinars };
    const empty = new Set<string>();
    for (const type of ["courses", "products", "webinars"]) {
      const section = sections.find((s) => s.type === type);
      const live = Boolean(section?.visible) && counts[type] > 0;
      if (!live) {
        empty.add(type);
        if (section) empty.add(section.id);
      }
    }
    return [...empty];
  } catch {
    return [];
  }
}
