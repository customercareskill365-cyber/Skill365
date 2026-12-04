"use client";

import React from "react";
import { useSiteSettings } from "@/components/providers/SiteSettingsProvider";

/**
 * The site logo as set in Admin › Branding: an uploaded picture, or the
 * built-in icon tile, optionally followed by the site name.
 */
export function BrandLogo({
  tone = "default",
  nameClassName = "font-headline text-headline-sm text-on-surface whitespace-nowrap",
}: {
  tone?: "default" | "onDark";
  nameClassName?: string;
}) {
  const { branding } = useSiteSettings();
  const hasLogo = Boolean(branding.logoUrl);
  const showName = !hasLogo || branding.showSiteNameNextToLogo;

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 min-w-0 max-w-full">
      {hasLogo ? (
        <img
          src={branding.logoUrl}
          alt={showName ? "" : branding.siteName}
          style={{ height: branding.logoHeight, maxWidth: branding.logoHeight * 4 }}
          className="w-auto object-contain shrink-0"
        />
      ) : (
        <span
          className={`inline-flex items-center justify-center w-9 h-9 rounded shrink-0 ${
            tone === "onDark" ? "bg-white text-[#0037B0]" : "bg-primary text-on-primary"
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {branding.logoIcon || "school"}
          </span>
        </span>
      )}
      {showName && <span className={`${nameClassName} truncate min-w-0`}>{branding.siteName}</span>}
    </span>
  );
}
