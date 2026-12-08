"use client";

import React from "react";
import { useSiteSettings } from "@/components/providers/SiteSettingsProvider";

/** The built-in Skill 365 logo: the bare mark for light backgrounds. */
export const SKILL365_LOGO = "/brand/skill365-logo.svg";
/** The same logo on its white circle, which stays readable on dark backgrounds. */
export const SKILL365_LOGO_CIRCLE = "/brand/skill365-logo-circle.svg";

/**
 * The site logo as set in Admin › Branding: an uploaded picture, optionally
 * followed by the site name, or else the built-in Skill 365 logo. The built-in
 * logo already contains the name, so no name is shown next to it.
 */
export function BrandLogo({
  tone = "default",
  height,
  nameClassName = "font-headline text-headline-sm text-on-surface whitespace-nowrap",
}: {
  tone?: "default" | "onDark";
  /** Overrides the logo height from Admin › Branding, in pixels. */
  height?: number;
  nameClassName?: string;
}) {
  const { branding } = useSiteSettings();
  const h = height ?? branding.logoHeight;

  if (!branding.logoUrl) {
    // On a dark surface the navy lettering needs the white circle behind it.
    if (tone === "onDark") {
      return <img src={SKILL365_LOGO_CIRCLE} alt={branding.siteName} style={{ height: h, width: h }} className="shrink-0" />;
    }
    return (
      <span className="inline-flex items-center shrink-0">
        <img src={SKILL365_LOGO} alt={branding.siteName} style={{ height: h }} className="w-auto shrink-0 dark:hidden" />
        <img
          src={SKILL365_LOGO_CIRCLE}
          alt={branding.siteName}
          style={{ height: h, width: h }}
          className="shrink-0 hidden dark:inline-block"
        />
      </span>
    );
  }

  const showName = branding.showSiteNameNextToLogo;
  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 min-w-0 max-w-full">
      <img
        src={branding.logoUrl}
        alt={showName ? "" : branding.siteName}
        style={{ height: h, maxWidth: h * 4 }}
        className="w-auto object-contain shrink-0"
      />
      {showName && <span className={`${nameClassName} truncate min-w-0`}>{branding.siteName}</span>}
    </span>
  );
}
