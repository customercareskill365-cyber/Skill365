"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";
import { saveUrlsForOffline } from "@/components/pwa/PwaManager";

interface PromptItem {
  id: string;
  category: string;
  title: string;
  role: string;
  context: string;
  task: string[];
}

export function PromptLibraryClient({
  product,
  prompts,
  licenseTier,
}: {
  product: {
    slug: string;
    title: string;
    subtitle: string;
    description: string;
  };
  prompts: PromptItem[];
  licenseTier: string;
}) {
  const { showToast } = useApp();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [offlineSaved, setOfflineSaved] = useState(false);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(prompts.map((p) => p.category)));
    return ["All", ...unique];
  }, [prompts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prompts.filter((p) => {
      const catMatch = selectedCategory === "All" || p.category === selectedCategory;
      const textMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.context.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [prompts, search, selectedCategory]);

  async function handleCopy(p: PromptItem) {
    const text = `[${p.id}] ${p.title}\nRole: ${p.role}\nContext: ${p.context}\nTask:\n${p.task.join("\n")}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(p.id);
      showToast(`Copied ${p.id} to clipboard`);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      showToast("Copy unavailable in this browser");
    }
  }

  async function handleSaveOffline() {
    const ok = await saveUrlsForOffline([
      `/downloads/prompts/${product.slug}`,
      `/api/downloads/${product.slug}`,
    ]);
    if (ok) {
      setOfflineSaved(true);
      showToast("Prompt library saved for offline access");
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-8 w-full">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:text-primary-container"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          Back to Learning Workspace
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSaveOffline}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline-variant bg-surface-container-low text-primary hover:border-primary font-label text-label-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {offlineSaved ? "offline_pin" : "download_for_offline"}
            </span>
            {offlineSaved ? "Saved Offline" : "Save Prompts Offline"}
          </button>

          <a
            href={`/api/downloads/${product.slug}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
            Download Markdown Pack
          </a>
        </div>
      </div>

      {/* Header Card */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              terminal
            </span>
            Unlocked Library · {licenseTier} License
          </span>
          <span className="font-mono text-mono-md text-primary tabular-nums">
            {prompts.length} Interactive Frameworks
          </span>
        </div>
        <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
          {product.title}
        </h1>
        <p className="font-body text-body-lg text-on-surface-variant max-w-3xl">
          {product.description}
        </p>

        {/* Search + Category Pills */}
        <div className="pt-4 border-t border-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search prompts by ID, role, or topic..."
              className="w-full pl-10 pr-4 py-2 rounded border border-outline-variant bg-surface-container-low text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors cursor-pointer ${
                    active
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-low text-on-surface-variant border border-outline-variant hover:border-primary"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Prompt Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filtered.map((p) => (
          <article
            key={p.id}
            className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col justify-between gap-4"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-sm">
                  {p.category}
                </span>
                <span className="font-mono text-mono-md text-primary">{p.id}</span>
              </div>
              <h2 className="font-title text-title-lg text-on-surface">{p.title}</h2>
              <div className="p-4 rounded-md bg-dark-surface text-dark-on-surface font-mono text-mono-md space-y-2">
                <p>
                  <strong className="text-dark-primary">Role:</strong> {p.role}
                </p>
                <p>
                  <strong className="text-dark-primary">Context:</strong> {p.context}
                </p>
                <div>
                  <strong className="text-dark-primary">Task:</strong>
                  {p.task.map((t) => (
                    <p key={t} className="text-dark-on-surface-variant">
                      {t}
                    </p>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => handleCopy(p)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {copiedId === p.id ? "check" : "content_copy"}
                </span>
                {copiedId === p.id ? "Copied!" : "Copy Full Prompt"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
