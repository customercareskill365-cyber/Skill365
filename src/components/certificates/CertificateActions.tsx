"use client";

import React, { useState } from "react";
import { useApp } from "@/components/providers/AppProviders";

export function CertificateActions({ code }: { code: string }) {
  const { showToast } = useApp();
  const [copied, setCopied] = useState(false);

  async function handleCopyLink() {
    try {
      const url = `${window.location.origin}/certificates/${code}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast("Verification URL copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Copy unavailable in this browser");
    }
  }

  return (
    <div className="no-print flex flex-wrap items-center justify-center gap-3">
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          print
        </span>
        Print / Save PDF
      </button>

      <button
        type="button"
        onClick={handleCopyLink}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:border-primary font-label text-label-lg cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {copied ? "check" : "share"}
        </span>
        {copied ? "Link Copied" : "Copy Verification Link"}
      </button>
    </div>
  );
}
