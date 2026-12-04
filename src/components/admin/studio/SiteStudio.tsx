"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import {
  PREVIEW_READY_MESSAGE,
  PREVIEW_SETTINGS_MESSAGE,
} from "@/components/providers/SiteSettingsProvider";
import type { SiteSettings } from "@/lib/site-settings-schema";
import { AppearancePanel, BrandingPanel } from "./BrandingAppearancePanels";
import { CustomerOptionsPanel, NavigationPanel, PageBuilderPanel } from "./ContentPanels";

export type StudioPanel = "branding" | "appearance" | "pages" | "navigation" | "customer";

const PANEL_SECTION: Record<StudioPanel, keyof SiteSettings> = {
  branding: "branding",
  appearance: "appearance",
  pages: "homepage",
  navigation: "navigation",
  customer: "customer",
};

const PANEL_NAME: Record<StudioPanel, string> = {
  branding: "Branding",
  appearance: "Appearance",
  pages: "Page Builder",
  navigation: "Navigation",
  customer: "Customer Options",
};

const PREVIEW_PAGES = [
  { path: "/", label: "Home page" },
  { path: "/contact", label: "Contact page" },
  { path: "/signin", label: "Sign-in page" },
];

const DESKTOP_WIDTH = 1280;

function LivePreview({ draft, defaultPath }: { draft: SiteSettings; defaultPath: string }) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState(defaultPath);
  const [reloadKey, setReloadKey] = useState(0);
  const [scale, setScale] = useState(0.5);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => setPath(defaultPath), [defaultPath]);

  const send = useCallback(() => {
    const win = frameRef.current?.contentWindow;
    if (win) win.postMessage({ type: PREVIEW_SETTINGS_MESSAGE, settings: draftRef.current }, window.location.origin);
  }, []);

  // The preview page announces itself when it loads (also after clicking links inside it).
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === PREVIEW_READY_MESSAGE && event.source === frameRef.current?.contentWindow) send();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [send]);

  useEffect(() => {
    const t = setTimeout(send, 120);
    return () => clearTimeout(t);
  }, [draft, send]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / DESKTOP_WIDTH)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const frameHeight = 720;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="relative flex w-2.5 h-2.5">
            <span className="absolute inline-flex w-full h-full rounded-full bg-primary opacity-60 animate-ping" />
            <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-primary" />
          </span>
          <span className="font-title text-title-md text-on-surface">Live preview</span>
          <span className="font-body text-body-sm text-on-surface-variant">(only you see unpublished changes)</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Preview page"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-2 py-1.5 font-label text-label-md"
          >
            {PREVIEW_PAGES.map((p) => (
              <option key={p.path} value={p.path}>
                {p.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            aria-label="Reload preview"
            title="Reload preview"
            className="inline-flex items-center justify-center w-8 h-8 rounded border border-outline-variant text-on-surface-variant hover:text-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
          </button>
        </div>
      </div>
      <div
        ref={boxRef}
        className="relative w-full overflow-hidden rounded-lg border border-outline-variant bg-surface shadow-sm"
        style={{ height: frameHeight * scale }}
      >
        <iframe
          key={`${path}-${reloadKey}`}
          ref={frameRef}
          src={path}
          title="Live preview of your site"
          onLoad={send}
          style={{
            width: DESKTOP_WIDTH,
            height: frameHeight,
            transform: `scale(${scale})`,
            transformOrigin: "0 0",
          }}
          className="absolute top-0 left-0 border-0"
        />
      </div>
    </div>
  );
}

export function SiteStudio({ panel }: { panel: StudioPanel }) {
  const router = useRouter();
  const { showToast } = useApp();
  const [saved, setSaved] = useState<SiteSettings | null>(null);
  const [defaults, setDefaults] = useState<SiteSettings | null>(null);
  const [draft, setDraftState] = useState<SiteSettings | null>(null);
  const [history, setHistory] = useState<SiteSettings[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/site-settings", { cache: "no-store" });
      if (!res.ok) {
        setError("Could not load site settings.");
        return;
      }
      const json = (await res.json()) as { settings: SiteSettings; defaults: SiteSettings; updatedAt: string | null };
      setSaved(json.settings);
      setDraftState(json.settings);
      setDefaults(json.defaults);
      setUpdatedAt(json.updatedAt);
    })();
  }, []);

  const dirty = Boolean(draft && saved && JSON.stringify(draft) !== JSON.stringify(saved));

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const lastPush = useRef(0);
  const draftRef = useRef<SiteSettings | null>(null);
  draftRef.current = draft;

  const setDraft = useCallback((updater: (d: SiteSettings) => SiteSettings) => {
    const current = draftRef.current;
    if (!current) return;
    const next = updater(current);
    draftRef.current = next;
    // Group rapid typing into one undo step.
    const now = Date.now();
    if (now - lastPush.current > 800) {
      setHistory((h) => [...h.slice(-49), current]);
    }
    lastPush.current = now;
    setDraftState(next);
    setError(null);
  }, []);

  function undo() {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory(history.slice(0, -1));
    draftRef.current = previous;
    setDraftState(previous);
    lastPush.current = 0;
  }

  async function publish() {
    if (!draft) return;
    setPublishing(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: draft }),
      });
      const json = (await res.json()) as { settings?: SiteSettings; updatedAt?: string; error?: string };
      if (!res.ok || !json.settings) {
        setError(json.error || "Could not publish changes.");
        showToast("Changes not published — see the message above", "error");
        return;
      }
      setSaved(json.settings);
      setDraftState(json.settings);
      setUpdatedAt(json.updatedAt ?? null);
      showToast("Published! Your site is updated.");
      router.refresh();
    } catch {
      setError("Network error — your changes are still here. Try again.");
    } finally {
      setPublishing(false);
    }
  }

  if (error && !draft) {
    return <p className="p-6 rounded-lg border border-error text-error font-body text-body-md">{error}</p>;
  }
  if (!draft || !defaults) {
    return <div className="h-96 rounded-lg bg-surface-container animate-pulse" />;
  }

  const sectionKey = PANEL_SECTION[panel];
  const props = { draft, setDraft };

  return (
    <div className="flex flex-col gap-5">
      {/* Publish bar */}
      <div
        className={`sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg border shadow-sm ${
          dirty ? "bg-tertiary-container text-on-tertiary-container border-transparent" : "bg-surface-container-lowest border-outline-variant"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {dirty ? "edit_note" : "cloud_done"}
          </span>
          <span className="font-label text-label-lg">
            {dirty ? "You have unpublished changes" : "Everything is published"}
          </span>
          {!dirty && updatedAt && (
            <span className="hidden sm:inline font-body text-body-sm text-on-surface-variant">
              · last published {new Date(updatedAt).toLocaleString()}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded border border-black/15 dark:border-white/20 font-label text-label-md cursor-pointer hover:bg-black/5"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {showPreview ? "visibility_off" : "visibility"}
            </span>
            {showPreview ? "Hide preview" : "Show preview"}
          </button>
          <button
            type="button"
            onClick={undo}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-black/15 dark:border-white/20 font-label text-label-md cursor-pointer hover:bg-black/5 disabled:opacity-40 disabled:cursor-default"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">undo</span>
            Undo
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftState(saved);
              setHistory([]);
            }}
            disabled={!dirty}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-black/15 dark:border-white/20 font-label text-label-md cursor-pointer hover:bg-black/5 disabled:opacity-40 disabled:cursor-default"
          >
            Discard changes
          </button>
          <button
            type="button"
            onClick={publish}
            disabled={!dirty || publishing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container cursor-pointer disabled:opacity-50 disabled:cursor-default"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">publish</span>
            {publishing ? "Publishing…" : "Publish"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="px-4 py-3 rounded-md bg-error-container text-on-error-container font-body text-body-md">
          {error}
        </p>
      )}

      <div className={`grid grid-cols-1 gap-6 items-start ${showPreview ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : ""}`}>
        <div className="flex flex-col gap-6 min-w-0">
          {panel === "branding" && <BrandingPanel {...props} />}
          {panel === "appearance" && <AppearancePanel {...props} />}
          {panel === "pages" && <PageBuilderPanel {...props} />}
          {panel === "navigation" && <NavigationPanel {...props} />}
          {panel === "customer" && <CustomerOptionsPanel {...props} />}

          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg border border-dashed border-outline-variant">
            <span className="font-body text-body-sm text-on-surface-variant">
              Want to start over? Put every {PANEL_NAME[panel]} setting back to how the site was originally built.
            </span>
            {confirmReset ? (
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraft((d) => ({ ...d, [sectionKey]: defaults[sectionKey] }));
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 rounded bg-error text-on-error font-label text-label-md cursor-pointer"
                >
                  Yes, reset {PANEL_NAME[panel]}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded border border-outline-variant font-label text-label-md cursor-pointer"
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3 py-1.5 rounded border border-outline-variant text-on-surface-variant font-label text-label-md hover:text-error hover:border-error cursor-pointer"
              >
                Reset {PANEL_NAME[panel]} to original
              </button>
            )}
          </div>
        </div>

        {showPreview && (
          <div className="xl:sticky xl:top-36 min-w-0">
            <LivePreview draft={draft} defaultPath={panel === "customer" ? "/contact" : "/"} />
          </div>
        )}
      </div>
    </div>
  );
}
