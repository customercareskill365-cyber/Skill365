"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";

export function TemplateWorkspaceClient({
  product,
  modules,
  licenseTier,
}: {
  product: {
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    imageUrl: string | null;
  };
  modules: Array<{ icon: string; title: string; description: string }>;
  licenseTier: string;
}) {
  const { showToast } = useApp();
  const storageKey = `skill365_tpl_checklist_${product.slug}`;
  const [checkedSteps, setCheckedSteps] = useState<string[]>([]);
  const [duplicated, setDuplicated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setCheckedSteps(JSON.parse(saved) as string[]);
    } catch {
      // ignore
    }
  }, [storageKey]);

  function toggleStep(title: string) {
    setCheckedSteps((prev) => {
      const next = prev.includes(title)
        ? prev.filter((item) => item !== title)
        : [...prev, title];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-8 w-full">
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

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setDuplicated(true);
              showToast("Template workspace link ready! Duplicated to your setup checklist.");
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded border border-outline-variant bg-surface-container-low text-primary hover:border-primary font-label text-label-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {duplicated ? "check_circle" : "content_copy"}
            </span>
            {duplicated ? "Workspace Duplicated" : "Duplicate to Workspace"}
          </button>

          <a
            href={`/api/downloads/${product.slug}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
            Download Starter Kit
          </a>
        </div>
      </div>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 bg-surface-container-low border-b lg:border-b-0 lg:border-r border-outline-variant">
          <img
            src={product.imageUrl || "/images/product-notion-os.png"}
            alt={product.title}
            className="w-full h-full object-cover aspect-video lg:aspect-auto"
          />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col gap-4 justify-center">
          <div className="flex flex-wrap items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md">
              Active {licenseTier} License
            </span>
            <span className="font-mono text-mono-md text-primary">{product.subtitle}</span>
          </div>
          <h1 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">
            {product.title}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {product.description}
          </p>
        </div>
      </section>

      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-headline text-headline-md text-on-surface">
            Included Modules &amp; Setup Checklist
          </h2>
          <span className="font-mono text-mono-md text-primary tabular-nums">
            {checkedSteps.length} / {modules.length} configured
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {modules.map((mod) => {
            const done = checkedSteps.includes(mod.title);
            return (
              <label
                key={mod.title}
                className={`p-5 rounded-md border flex items-start gap-3.5 cursor-pointer transition-colors ${
                  done
                    ? "bg-surface-container-low border-primary"
                    : "bg-surface-container-lowest border-outline-variant hover:border-primary"
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => toggleStep(mod.title)}
                  className="mt-1 rounded border-outline text-primary focus:ring-primary"
                />
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 text-primary">
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {mod.icon}
                    </span>
                    <span className="font-title text-title-md text-on-surface">
                      {mod.title}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {mod.description}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      </section>
    </div>
  );
}
