"use client";

import React, { useRef, useState } from "react";
import { useApp } from "@/components/providers/AppProviders";
import { UPLOAD_LIMITS, formatBytes, type UploadKind } from "@/lib/course-launch";
import { uploadCourseFile, type UploadedFile } from "./uploadFile";

const ACCEPT: Record<UploadKind, string> = {
  IMAGE: "image/png,image/jpeg,image/webp,image/gif",
  VIDEO: "video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm",
  DOCUMENT: ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.txt,.md,.csv",
};

/** A button that picks a file, uploads it with a progress bar and hands back the saved file. */
export function UploadButton({
  courseId,
  purpose,
  kinds,
  label,
  onUploaded,
  tone = "default",
}: {
  courseId: string;
  purpose: string;
  kinds: UploadKind[];
  label: string;
  onUploaded: (file: UploadedFile) => void;
  tone?: "default" | "primary";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const { showToast } = useApp();
  const maxBytes = Math.max(...kinds.map((k) => UPLOAD_LIMITS[k]));

  async function handleFile(file: File) {
    if (file.size > maxBytes) {
      showToast(
        kinds.includes("VIDEO") && file.type.startsWith("video/")
          ? `Short videos can be up to ${formatBytes(UPLOAD_LIMITS.VIDEO)}. Put full lessons on YouTube as Unlisted and paste the link.`
          : `This file is larger than ${formatBytes(maxBytes)}.`,
        "error"
      );
      return;
    }
    setProgress(0);
    try {
      const saved = await uploadCourseFile(courseId, purpose, file, setProgress);
      onUploaded(saved);
      showToast(`Uploaded ${saved.fileName}`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const tones = {
    default: "border border-outline-variant text-on-surface hover:text-primary hover:border-primary bg-surface-container-lowest",
    primary: "bg-primary text-on-primary hover:bg-primary-container border border-primary",
  };

  return (
    <div className="self-start inline-flex flex-col gap-1 shrink-0">
      <input
        ref={inputRef}
        type="file"
        accept={kinds.map((k) => ACCEPT[k]).join(",")}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />
      <button
        type="button"
        disabled={progress !== null}
        onClick={() => inputRef.current?.click()}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded font-label text-label-md transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-default ${tones[tone]}`}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          upload
        </span>
        {progress !== null ? `Uploading… ${progress}%` : label}
      </button>
      {progress !== null && (
        <div className="h-1 w-full rounded bg-surface-container overflow-hidden" aria-hidden="true">
          <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
      <span className="font-body text-[12px] text-on-surface-variant">
        Up to {formatBytes(maxBytes)}
      </span>
    </div>
  );
}
