"use client";

import React, { useState } from "react";
import { useApp } from "@/components/providers/AppProviders";
import { Icon } from "@/components/ui/Icon";

export function SamplePromptCard({
  prompt,
}: {
  prompt: {
    id: string;
    category: string;
    title: string;
    role: string;
    context: string;
    task: string[];
  };
}) {
  const { showToast } = useApp();
  const [copied, setCopied] = useState(false);

  const rawText = `Role: ${prompt.role}\nContext: ${prompt.context}\nTask:\n${prompt.task.join("\n")}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(rawText);
      setCopied(true);
      showToast("Sample prompt copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Copy unavailable in this browser");
    }
  }

  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-headline text-headline-md text-on-surface">
          Sample prompt inside
        </h2>
        <div className="flex items-center gap-2">
          <span className="font-body text-body-sm text-on-surface-variant">{prompt.id}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-low text-primary border border-outline-variant hover:border-primary font-label text-label-md cursor-pointer"
          >
            <Icon name={copied ? "check" : "content_copy"} className="text-[16px]" />
            <span>{copied ? "Copied" : "Copy prompt"}</span>
          </button>
        </div>
      </div>

      <div className="p-5 rounded-md bg-dark-surface text-dark-on-surface border border-dark-outline-variant flex flex-col gap-3">
        <p className="font-title text-title-md text-white">{prompt.title}</p>
        <div className="font-mono text-mono-md text-dark-on-surface-variant space-y-2 leading-relaxed">
          <p>
            <strong className="text-dark-primary">Role:</strong> {prompt.role}
          </p>
          <p>
            <strong className="text-dark-primary">Context:</strong> {prompt.context}
          </p>
          <div>
            <strong className="text-dark-primary">Task:</strong>
            {prompt.task.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
