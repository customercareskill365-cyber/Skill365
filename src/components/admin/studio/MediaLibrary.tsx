"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/providers/AppProviders";

export interface MediaAssetItem {
  id: string;
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  alt: string;
  createdAt: string;
}

/** Pictures that ship with the site, offered alongside uploads in the picker. */
const BUILT_IN_IMAGES = [
  "/images/hero-learning.jpg",
  "/images/course-ai-workflow.jpg",
  "/images/course-design-systems.jpg",
  "/images/course-growth-sql.png",
  "/images/product-notion-os.png",
  "/images/bundle-ai-builder.png",
  "/icons/icon-512.png",
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function MediaLibrary({
  pickMode = false,
  onPick,
}: {
  pickMode?: boolean;
  onPick?: (url: string) => void;
}) {
  const { showToast } = useApp();
  const [assets, setAssets] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [query, setQuery] = useState("");
  const [altDrafts, setAltDrafts] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/media", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as { assets: MediaAssetItem[] };
        setAssets(json.assets);
      } else {
        showToast("Could not load your pictures", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  async function upload(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;
    setUploading(true);
    try {
      const form = new FormData();
      list.forEach((f) => form.append("files", f));
      const res = await fetch("/api/admin/media", { method: "POST", body: form });
      const json = (await res.json()) as { assets?: MediaAssetItem[]; error?: string };
      if (!res.ok || !json.assets) {
        showToast(json.error || "Upload failed", "error");
        return;
      }
      setAssets((prev) => [...json.assets!, ...prev]);
      showToast(list.length === 1 ? "Picture uploaded" : `${list.length} pictures uploaded`);
      if (pickMode && json.assets.length === 1 && onPick) onPick(json.assets[0].url);
    } catch {
      showToast("Network error while uploading", "error");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function saveAlt(asset: MediaAssetItem) {
    const alt = altDrafts[asset.id];
    if (alt === undefined || alt === asset.alt) return;
    const res = await fetch(`/api/admin/media/${asset.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alt }),
    });
    if (res.ok) {
      setAssets((prev) => prev.map((a) => (a.id === asset.id ? { ...a, alt } : a)));
      showToast("Description saved");
    } else {
      showToast("Could not save description", "error");
    }
  }

  async function remove(id: string) {
    const res = await fetch(`/api/admin/media/${id}`, { method: "DELETE" });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    setConfirmDelete(null);
    if (res.ok) {
      setAssets((prev) => prev.filter((a) => a.id !== id));
      showToast("Picture deleted");
    } else {
      showToast(json.error || "Could not delete picture", "error");
    }
  }

  const q = query.trim().toLowerCase();
  const visible = assets.filter(
    (a) => !q || a.fileName.toLowerCase().includes(q) || a.alt.toLowerCase().includes(q)
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Upload zone */}
      <div
        onDragOver={(e) => {
          if (Array.from(e.dataTransfer.types).includes("Files")) {
            e.preventDefault();
            setDragging(true);
          }
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
        }}
        className={`flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-lg border-2 border-dashed transition-colors ${
          dragging ? "border-primary bg-surface-container" : "border-outline-variant bg-surface-container-low"
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container-lowest text-primary border border-outline-variant">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              {uploading ? "progress_activity" : "cloud_upload"}
            </span>
          </span>
          <div className="flex flex-col">
            <span className="font-title text-title-md text-on-surface">
              {uploading ? "Uploading…" : "Drag pictures here to upload"}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              PNG, JPG, WebP, GIF or ICO · up to 5 MB each
            </span>
          </div>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/x-icon,.ico"
          multiple
          className="sr-only"
          id="media-upload-input"
          onChange={(e) => e.target.files && upload(e.target.files)}
        />
        <label
          htmlFor="media-upload-input"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add_photo_alternate
          </span>
          Choose files
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-title text-title-lg text-on-surface">
          Your uploads <span className="text-on-surface-variant tabular-nums">({assets.length})</span>
        </h3>
        <input
          type="search"
          placeholder="Search pictures…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full sm:w-64 rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-3 py-2 font-body text-body-md"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="aspect-[4/3] rounded-lg bg-surface-container animate-pulse" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="p-6 text-center rounded-lg border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface-variant">
          {assets.length === 0 ? "No uploads yet. Upload your logo or photos above." : "No pictures match your search."}
        </p>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {visible.map((asset) => (
            <li
              key={asset.id}
              className="flex flex-col bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden"
            >
              <button
                type="button"
                disabled={!pickMode}
                onClick={() => onPick?.(asset.url)}
                className={`aspect-[4/3] bg-[repeating-conic-gradient(#e5e5e5_0%_25%,#ffffff_0%_50%)] bg-[length:16px_16px] flex items-center justify-center ${
                  pickMode ? "cursor-pointer hover:ring-2 hover:ring-primary" : "cursor-default"
                }`}
                aria-label={pickMode ? `Use ${asset.fileName}` : asset.fileName}
              >
                <img src={asset.url} alt={asset.alt} className="max-w-full max-h-full object-contain" />
              </button>
              <div className="p-3 flex flex-col gap-2">
                <span className="font-label text-label-md text-on-surface truncate" title={asset.fileName}>
                  {asset.fileName}
                </span>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {asset.width && asset.height ? `${asset.width}×${asset.height} · ` : ""}
                  {formatBytes(asset.sizeBytes)}
                </span>
                {pickMode ? (
                  <button
                    type="button"
                    onClick={() => onPick?.(asset.url)}
                    className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-container cursor-pointer"
                  >
                    Use this picture
                  </button>
                ) : (
                  <>
                    <input
                      type="text"
                      aria-label={`Description of ${asset.fileName}`}
                      placeholder="Describe the picture"
                      value={altDrafts[asset.id] ?? asset.alt}
                      maxLength={300}
                      onChange={(e) => setAltDrafts((d) => ({ ...d, [asset.id]: e.target.value }))}
                      onBlur={() => saveAlt(asset)}
                      className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-2 py-1.5 font-body text-body-sm"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(window.location.origin + asset.url);
                            showToast("Link copied");
                          } catch {
                            showToast(asset.url, "info");
                          }
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded border border-outline-variant text-on-surface-variant font-label text-label-sm hover:text-primary hover:border-primary cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          link
                        </span>
                        Copy link
                      </button>
                      {confirmDelete === asset.id ? (
                        <button
                          type="button"
                          onClick={() => remove(asset.id)}
                          className="inline-flex items-center justify-center px-2 py-1.5 rounded bg-error text-on-error font-label text-label-sm cursor-pointer"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete ${asset.fileName}`}
                          onClick={() => setConfirmDelete(asset.id)}
                          className="inline-flex items-center justify-center px-2 py-1.5 rounded border border-outline-variant text-on-surface-variant hover:text-error hover:border-error cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {pickMode && (
        <div className="flex flex-col gap-3 pt-2 border-t border-outline-variant">
          <h3 className="font-title text-title-md text-on-surface">Built-in pictures</h3>
          <ul className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {BUILT_IN_IMAGES.map((src) => (
              <li key={src}>
                <button
                  type="button"
                  onClick={() => onPick?.(src)}
                  aria-label={`Use ${src.split("/").pop()}`}
                  className="w-full aspect-square rounded-md overflow-hidden border border-outline-variant hover:ring-2 hover:ring-primary cursor-pointer"
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
