"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { useSiteSettings } from "@/components/providers/SiteSettingsProvider";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { NavItemLink } from "@/components/layout/NavItemLink";
import { getSocialLinks, SOCIAL_LABELS, SocialIcon } from "@/components/brand/SocialIcons";

export function SiteFooter() {
  const pathname = usePathname();
  const { branding, navigation, appearance } = useSiteSettings();
  if (pathname === "/signin" || pathname.startsWith("/preview/")) return null;

  const style = appearance.footerStyle;
  const onDark = style !== "light";
  const footerLinks = navigation.footer.filter((link) => link.visible);
  const socials = getSocialLinks(branding);

  const shell =
    style === "brand"
      ? "bg-[var(--footer-bg)] dark:bg-[#0C0E16] text-white border-t border-transparent dark:border-outline-variant"
      : style === "dark"
      ? "bg-[#11131B] text-white border-t border-[#282932]"
      : "bg-surface-container-low text-on-surface border-t border-outline-variant";
  const heading = onDark ? "text-white" : "text-on-surface";
  const muted = onDark ? "text-white/75" : "text-on-surface-variant";
  const link = onDark
    ? "text-white/75 hover:text-white"
    : "text-on-surface-variant hover:text-primary";
  const divider = onDark ? "border-white/15" : "border-outline-variant";
  const chip = onDark
    ? "bg-white/10 text-white hover:bg-white hover:text-[#11131B]"
    : "bg-surface-container-lowest text-on-surface border border-outline-variant hover:border-primary hover:text-primary";

  return (
    <footer
      id="contact"
      style={{ "--footer-bg": appearance.light.primary } as React.CSSProperties}
      className={`no-print pb-20 md:pb-0 ${shell}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className={`grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b ${divider}`}>
          <div className="md:col-span-5 flex flex-col gap-3">
            <BrandLogo
              tone={onDark ? "onDark" : "default"}
              nameClassName={`font-headline text-headline-sm ${heading}`}
            />
            {branding.footerAbout && (
              <p className={`font-body text-body-md max-w-sm text-pretty ${muted}`}>
                {branding.footerAbout}
              </p>
            )}
          </div>

          {footerLinks.length > 0 && (
            <div className="md:col-span-3 flex flex-col gap-3">
              <h3 className={`font-title text-title-md ${heading}`}>{navigation.footerHeading}</h3>
              <ul className="flex flex-col gap-2">
                {footerLinks.map((item) => (
                  <li key={item.id}>
                    <NavItemLink
                      link={item}
                      className={`font-body text-body-md transition-colors duration-state-change ease-state-change ${link}`}
                    >
                      {item.label}
                    </NavItemLink>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {socials.length > 0 && (
            <div className="md:col-span-4 flex flex-col gap-3">
              <h3 className={`font-title text-title-md ${heading}`}>Connect With Us</h3>
              <p className={`font-body text-body-sm ${muted}`}>
                Questions about courses, team licenses, or custom bundles? Reach out directly:
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {socials.map((social) => (
                  <a
                    key={social.key}
                    href={social.href}
                    {...(social.key === "email"
                      ? {}
                      : { target: "_blank", rel: "noopener noreferrer" })}
                    aria-label={`${branding.siteName} on ${SOCIAL_LABELS[social.key]}`}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded transition-colors duration-state-change ease-state-change ${chip}`}
                  >
                    <SocialIcon name={social.key} />
                    <span className="font-label text-label-md">{SOCIAL_LABELS[social.key]}</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className={`font-body text-body-sm ${muted}`}>{branding.copyright}</p>
          {branding.contactEmail && (
            <p className={`font-body text-body-sm ${muted}`}>{branding.contactEmail}</p>
          )}
        </div>
      </div>
    </footer>
  );
}
