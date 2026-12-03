import type { Metadata, Viewport } from "next";
import { Wix_Madefor_Display, Instrument_Sans, Source_Code_Pro } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { PwaManager } from "@/components/pwa/PwaManager";

const wix = Wix_Madefor_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-wix",
});

const instrument = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument",
});

const sourceCode = Source_Code_Pro({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-source-code",
});

export const metadata: Metadata = {
  title: "Skill 365 — Recorded Courses, Digital Products & Live Webinars",
  description:
    "Self-paced recorded courses, production-ready templates, and live expert webinars built to help professionals and creators ship faster.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Skill 365",
  },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0037B0" },
    { media: "(prefers-color-scheme: dark)", color: "#11131B" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${wix.variable} ${instrument.variable} ${sourceCode.variable}`}
    >
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(localStorage.getItem('skill365_theme')==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col">
        <AppProviders>
          <PwaManager />
          <SiteHeader />
          <CartDrawer />
          <main className="flex-1 flex flex-col">{children}</main>
          <SiteFooter />
          <MobileBottomNav />
        </AppProviders>
      </body>
    </html>
  );
}
