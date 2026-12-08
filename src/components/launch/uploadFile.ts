"use client";

export interface UploadedFile {
  id: string;
  courseId: string | null;
  kind: "IMAGE" | "VIDEO" | "DOCUMENT";
  purpose: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  isPublic: boolean;
  uploadedById: string | null;
  uploadedByName: string;
  uploadedByEmail: string;
  createdAt: string;
  url: string;
}

/**
 * Send one file to the server as the raw request body, reporting progress.
 * Resolves with the saved file, or rejects with a readable message.
 */
export function uploadCourseFile(
  courseId: string,
  purpose: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedFile> {
  return new Promise((resolve, reject) => {
    const qs = new URLSearchParams({ courseId, purpose, name: file.name });
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/trainer/files?${qs.toString()}`);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let json: { file?: UploadedFile; error?: string } = {};
      try {
        json = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && json.file) resolve(json.file);
      else if (xhr.status === 413 && !json.error) reject(new Error("This file is too large for the server."));
      else reject(new Error(json.error || "Upload failed. Please try again."));
    };
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
    xhr.send(file);
  });
}
