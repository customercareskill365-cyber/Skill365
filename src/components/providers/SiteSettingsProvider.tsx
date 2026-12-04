"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  buildThemeCss,
  DEFAULT_SETTINGS,
  googleFontsHref,
  normalizeSettings,
  type SiteSettings,
} from "@/lib/site-settings-schema";

export const PREVIEW_READY_MESSAGE = "skill365:preview-ready";
export const PREVIEW_SETTINGS_MESSAGE = "skill365:preview-settings";

const SiteSettingsContext = createContext<SiteSettings>(DEFAULT_SETTINGS);

/**
 * Makes the Admin-controlled site settings available to every client component.
 * When the page is shown inside the Admin editor's preview frame, it also accepts
 * the editor's unsaved draft so the Admin sees changes live before publishing.
 */
export function SiteSettingsProvider({
  initial,
  children,
}: {
  initial: SiteSettings;
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState<SiteSettings>(initial);
  const [isPreview, setIsPreview] = useState(false);

  useEffect(() => {
    setSettings(initial);
  }, [initial]);

  useEffect(() => {
    if (window.parent === window) return;

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== PREVIEW_SETTINGS_MESSAGE) return;
      setSettings(normalizeSettings(event.data.settings));
      setIsPreview(true);
    };
    window.addEventListener("message", onMessage);
    try {
      window.parent.postMessage({ type: PREVIEW_READY_MESSAGE }, window.location.origin);
    } catch {
      // parent is another origin: no preview
    }
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <SiteSettingsContext.Provider value={settings}>
      {isPreview && (
        <>
          <link rel="stylesheet" href={googleFontsHref(settings.appearance)} />
          <style>{buildThemeCss(settings.appearance, { forceColors: true })}</style>
        </>
      )}
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings(): SiteSettings {
  return useContext(SiteSettingsContext);
}
