"use client";

import React, { useEffect, useState } from "react";
import { useSiteSettings } from "@/components/providers/SiteSettingsProvider";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export async function saveUrlsForOffline(urls: string[]): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: "CACHE_OFFLINE_URLS",
      urls,
    });
    return true;
  }
  if ("caches" in window) {
    const cache = await caches.open("skill365-offline-content-v2");
    await Promise.all(
      urls.map(async (u) => {
        try {
          const r = await fetch(u);
          if (r.ok) await cache.put(u, r);
        } catch {
          // ignore
        }
      })
    );
    return true;
  }
  return false;
}

export function PwaManager() {
  const { customer, branding } = useSiteSettings();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((reg) => reg.update())
        .catch(() => undefined);
      let reloaded = false;
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController || reloaded) return;
        reloaded = true;
        window.location.reload();
      });
    }

    const handleOffline = () => setIsOffline(!navigator.onLine);
    handleOffline();
    window.addEventListener("online", handleOffline);
    window.addEventListener("offline", handleOffline);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    return () => {
      window.removeEventListener("online", handleOffline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  return (
    <>
      {isOffline && (
        <div
          role="status"
          className="no-print bg-tertiary-container text-on-tertiary-container px-4 py-2 text-center font-label text-label-md flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            cloud_off
          </span>
          You are offline. Saved lessons, notes, and prompt libraries remain available.
        </div>
      )}

      {installEvent && !dismissed && customer.showInstallPrompt && (
        <div className="no-print fixed bottom-20 md:bottom-6 left-4 right-4 md:left-6 md:right-auto md:max-w-sm z-40 bg-surface-container-lowest border border-outline-variant rounded-lg p-4 shadow-lg flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                install_mobile
              </span>
            </span>
            <div>
              <p className="font-title text-title-md text-on-surface">Install {branding.siteName}</p>
              <p className="font-body text-body-sm text-on-surface-variant">
                Access courses & prompts offline like a native app.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await installEvent.prompt();
                await installEvent.userChoice;
                setInstallEvent(null);
              }}
              className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-container cursor-pointer"
            >
              Install
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss install banner"
              className="p-1.5 rounded text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
