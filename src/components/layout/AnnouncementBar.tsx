"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSiteSettings } from "@/components/providers/SiteSettingsProvider";

const DISMISS_KEY = "skill365_announcement_dismissed";

export function AnnouncementBar() {
  const pathname = usePathname();
  const { customer } = useSiteSettings();
  const bar = customer.announcement;
  const [dismissedText, setDismissedText] = useState<string | null>(null);

  useEffect(() => {
    try {
      setDismissedText(localStorage.getItem(DISMISS_KEY));
    } catch {
      // ignore
    }
  }, []);

  if (!bar.enabled || !bar.text.trim()) return null;
  if (pathname === "/signin" || pathname.startsWith("/preview/")) return null;
  if (bar.dismissible && dismissedText === bar.text) return null;

  const tone =
    bar.style === "accent"
      ? "bg-tertiary-container text-on-tertiary-container"
      : bar.style === "neutral"
      ? "bg-surface-container-high text-on-surface border-b border-outline-variant"
      : "bg-primary text-on-primary";

  const isExternal = /^(https?:|mailto:|tel:)/i.test(bar.linkHref);

  return (
    <div role="region" aria-label="Announcement" className={`no-print ${tone}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-center gap-3 text-center">
        <p className="font-label text-label-md">
          {bar.text}
          {bar.linkLabel && bar.linkHref && (
            <>
              {" "}
              {isExternal ? (
                <a href={bar.linkHref} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 font-semibold">
                  {bar.linkLabel}
                </a>
              ) : (
                <Link href={bar.linkHref} className="underline underline-offset-2 font-semibold">
                  {bar.linkLabel}
                </Link>
              )}
            </>
          )}
        </p>
        {bar.dismissible && (
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => {
              setDismissedText(bar.text);
              try {
                localStorage.setItem(DISMISS_KEY, bar.text);
              } catch {
                // ignore
              }
            }}
            className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded hover:bg-black/10 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
