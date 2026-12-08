"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { Card, SmallButton } from "@/components/admin/studio/fields";
import { formatPrice } from "@/lib/format";
import type { BuiltInTemplate, CourseTemplateData } from "@/lib/course-launch";

interface SavedTemplate {
  id: string;
  name: string;
  description: string;
  createdById: string | null;
  createdByName: string;
  createdAt: string;
  data: CourseTemplateData | null;
}

interface CourseSummary {
  id: string;
  slug: string;
  title: string;
  priceCents: number;
  imageUrl: string;
  published: boolean;
  lessonCountLabel: string;
  instructor?: { name: string };
}

function lessonTotal(data: CourseTemplateData | null): number {
  return data?.modules.reduce((n, m) => n + m.lessons.length, 0) ?? 0;
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** /trainer/launch: start a new course from a template, or open the editor for an existing one. */
export function LaunchHome() {
  const router = useRouter();
  const { user, authLoading, showToast } = useApp();
  const [builtIn, setBuiltIn] = useState<BuiltInTemplate[]>([]);
  const [saved, setSaved] = useState<SavedTemplate[]>([]);
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [templateId, setTemplateId] = useState("builtin-blank");
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const [tRes, oRes] = await Promise.all([
      fetch("/api/trainer/templates", { cache: "no-store" }),
      fetch("/api/trainer/overview", { cache: "no-store" }),
    ]);
    if (tRes.status === 401) return router.replace("/signin");
    if (tRes.status === 403) return setForbidden(true);
    const t = await tRes.json();
    setBuiltIn(t.builtIn);
    setSaved(t.saved);
    if (oRes.ok) setCourses((await oRes.json()).courses);
  }, [router]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) return router.replace("/signin");
    load();
  }, [authLoading, user, router, load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/trainer/launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, templateId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(json.error || "Couldn't create the course", "error");
        return;
      }
      showToast("Draft course created. Fill in the details, then press Launch.", "success");
      router.push(`/trainer/launch/${json.course.id}`);
    } finally {
      setCreating(false);
    }
  }

  async function importTemplate(file: File) {
    if (file.size > 1024 * 1024) return showToast("Template files are small (under 1 MB). Is this the right file?", "error");
    let parsed: { name?: string; description?: string; data?: unknown };
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      return showToast("This isn't a template file (.json) from the course editor.", "error");
    }
    const res = await fetch("/api/trainer/templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: parsed.name || file.name.replace(/\.json$/i, ""),
        description: parsed.description || "",
        data: parsed.data ?? parsed,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (fileRef.current) fileRef.current.value = "";
    if (!res.ok) return showToast(json.error || "Couldn't upload the template", "error");
    showToast("Template uploaded", "success");
    setTemplateId(json.template.id);
    await load();
  }

  async function deleteTemplate(id: string) {
    const res = await fetch(`/api/trainer/templates/${id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return showToast(json.error || "Couldn't delete", "error");
    if (templateId === id) setTemplateId("builtin-blank");
    await load();
  }

  if (forbidden) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center flex flex-col items-center gap-4">
        <h1 className="font-headline text-headline-md text-on-surface">Trainer or Admin account needed</h1>
        <p className="font-body text-body-md text-on-surface-variant">Sign in with a Trainer or Admin account to launch courses.</p>
        <Link href="/signin" className="px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-md">
          Switch account
        </Link>
      </div>
    );
  }

  const allTemplates = [
    ...builtIn.map((t) => ({ id: t.id, name: t.name, description: t.description, data: t.data, by: "Ready-made", mine: false })),
    ...saved.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      data: t.data,
      by: `Saved by ${t.createdByName}`,
      mine: user?.role === "ADMIN" || t.createdById === user?.id,
    })),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-8 w-full">
      <section className="flex flex-col gap-2">
        <Link
          href={user?.role === "ADMIN" ? "/admin" : "/trainer"}
          className="self-start inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
          {user?.role === "ADMIN" ? "Admin Portal" : "Trainer Portal"}
        </Link>
        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">Course launch editor</h1>
        <p className="font-body text-body-lg text-on-surface-variant">
          Start a course from a template, then set the name, price, thumbnail, videos and resources in one place.
        </p>
      </section>

      <Card title="Launch a new course" description="Pick a template to start from. New courses stay as drafts until you press Launch." icon="rocket_launch">
        <form onSubmit={create} className="flex flex-col gap-5">
          <div role="radiogroup" aria-label="Template" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {allTemplates.map((t) => {
              const selected = templateId === t.id;
              return (
                <div
                  key={t.id}
                  className={`relative rounded-md border p-4 flex flex-col gap-1.5 ${
                    selected ? "border-primary ring-2 ring-primary/30 bg-surface-container-low" : "border-outline-variant"
                  }`}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setTemplateId(t.id)}
                    className="absolute inset-0 cursor-pointer rounded-md"
                    aria-label={t.name}
                  />
                  <span className="font-title text-title-md text-on-surface pointer-events-none">{t.name}</span>
                  <span className="font-body text-body-sm text-on-surface-variant pointer-events-none">{t.description}</span>
                  <span className="font-body text-[12px] text-on-surface-variant pointer-events-none">
                    {t.data ? `${plural(t.data.modules.length, "module")} · ${plural(lessonTotal(t.data), "lesson")}` : "—"}
                    {t.data?.priceCents !== undefined ? ` · ${formatPrice(t.data.priceCents)}` : ""} · {t.by}
                  </span>
                  {t.mine && (
                    <span className="relative self-start mt-1">
                      <SmallButton tone="danger" icon="delete" onClick={() => deleteTemplate(t.id)}>
                        Delete
                      </SmallButton>
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <label className="flex-1 flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Course name</span>
              <input
                required
                minLength={3}
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. ChatGPT for Small Business"
                className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-3 py-2 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
            <button
              type="submit"
              disabled={creating || title.trim().length < 3}
              className="px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container disabled:opacity-60 cursor-pointer"
            >
              {creating ? "Creating…" : "Create draft course"}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant">
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importTemplate(f);
              }}
            />
            <SmallButton icon="upload_file" onClick={() => fileRef.current?.click()}>
              Upload a template file
            </SmallButton>
            <span className="font-body text-body-sm text-on-surface-variant">
              Use a .json file from “Download template file” in any course&apos;s Templates tab.
            </span>
          </div>
        </form>
      </Card>

      <Card title={user?.role === "ADMIN" ? "All courses" : "Your courses"} icon="school">
        {courses === null ? (
          <div className="h-24 bg-surface-container rounded animate-pulse" />
        ) : courses.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant">No courses yet.</p>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {courses.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/trainer/launch/${c.id}`}
                  className="flex gap-3 p-3 rounded-md border border-outline-variant hover:border-primary transition-colors"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.imageUrl} alt="" className="w-28 aspect-video object-cover rounded bg-surface-container shrink-0" />
                  <span className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-title text-title-sm text-on-surface truncate">{c.title}</span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {formatPrice(c.priceCents)} · {c.published ? "Live" : "Draft"}
                      {c.instructor ? ` · ${c.instructor.name}` : ""}
                    </span>
                    <span className="font-label text-label-sm text-primary">Open editor →</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
