import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/site-settings";

export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getSiteSettings();
  return { title: `Trainer studio — ${branding.siteName}` };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
