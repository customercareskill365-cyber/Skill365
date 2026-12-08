"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { Card, FieldGrid, SelectField, SmallButton, TextArea, TextField, Toggle } from "@/components/admin/studio/fields";
import { formatPrice, getVideoEmbed, safeJsonParse } from "@/lib/format";
import { PURPOSE_LABELS, formatBytes } from "@/lib/course-launch";
import { UploadButton } from "./UploadButton";
import { LessonsPanel } from "./LessonsPanel";
import { ResourcesPanel } from "./ResourcesPanel";
import type { LaunchCourse, Viewer } from "./types";
import type { UploadedFile } from "./uploadFile";

const BUILT_IN_PICTURES = [
  { value: "/images/course-ai-workflow.jpg", label: "AI Workflow" },
  { value: "/images/course-design-systems.jpg", label: "Design Systems" },
  { value: "/images/course-growth-sql.png", label: "Growth & SQL" },
  { value: "/images/hero-learning.jpg", label: "Learning Studio" },
];

const LEVELS = ["All Levels", "Beginner", "Intermediate", "Practical", "Advanced"].map((v) => ({ value: v, label: v }));

type TabId = "details" | "media" | "lessons" | "resources" | "templates" | "uploads";
const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "details", label: "Name & price", icon: "edit_note" },
  { id: "media", label: "Thumbnail & videos", icon: "image" },
  { id: "lessons", label: "Lessons & videos", icon: "play_lesson" },
  { id: "resources", label: "Resources", icon: "folder_open" },
  { id: "templates", label: "Templates", icon: "dashboard_customize" },
  { id: "uploads", label: "Uploads", icon: "cloud_upload" },
];

interface DetailsDraft {
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: string;
  price: string;
  durationLabel: string;
  updatedLabel: string;
  outcomes: string;
  featured: boolean;
}

function toDraft(c: LaunchCourse): DetailsDraft {
  return {
    title: c.title,
    subtitle: c.subtitle,
    description: c.description,
    category: c.category,
    level: c.level,
    price: String(c.priceCents / 100),
    durationLabel: c.durationLabel,
    updatedLabel: c.updatedLabel,
    outcomes: safeJsonParse<string[]>(c.outcomesJson, []).join("\n"),
    featured: c.featured,
  };
}

export function CourseLaunchEditor({ courseId }: { courseId: string }) {
  const router = useRouter();
  const { user, authLoading, showToast } = useApp();
  const [course, setCourse] = useState<LaunchCourse | null>(null);
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("details");
  const [draft, setDraft] = useState<DetailsDraft | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/trainer/launch/${courseId}`, { cache: "no-store" });
    if (res.status === 401) {
      router.replace("/signin");
      return;
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLoadError(json.error || "Unable to open this course");
      return;
    }
    setCourse(json.course);
    setViewer(json.viewer);
    setDraft((prev) => prev ?? toDraft(json.course));
  }, [courseId, router]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/signin");
      return;
    }
    load();
  }, [authLoading, user, router, load]);

  /** Save any course / launch fields, then refresh from the server. */
  const patch = useCallback(
    async (body: Record<string, unknown>, okMessage = "Saved"): Promise<boolean> => {
      setSaving(true);
      try {
        const res = await fetch(`/api/trainer/launch/${courseId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(json.error || "Couldn't save", "error");
          return false;
        }
        setCourse(json.course);
        showToast(okMessage, "success");
        return true;
      } finally {
        setSaving(false);
      }
    },
    [courseId, showToast]
  );

  const dirty = useMemo(() => {
    if (!course || !draft) return false;
    return JSON.stringify(toDraft(course)) !== JSON.stringify(draft);
  }, [course, draft]);

  async function saveDetails() {
    if (!draft) return;
    const price = Number(draft.price);
    if (!Number.isFinite(price) || price < 0) {
      showToast("Enter the price in rupees, for example 499", "error");
      return;
    }
    const ok = await patch({
      title: draft.title,
      subtitle: draft.subtitle,
      description: draft.description,
      category: draft.category,
      level: draft.level,
      priceRupees: price,
      durationLabel: draft.durationLabel,
      updatedLabel: draft.updatedLabel,
      outcomes: draft.outcomes.split("\n").map((s) => s.trim()).filter(Boolean),
      featured: draft.featured,
    });
    if (ok) setDraft(null);
  }

  // After a save the server copy is the truth again.
  useEffect(() => {
    if (course && draft === null) setDraft(toDraft(course));
  }, [course, draft]);

  if (loadError) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center flex flex-col items-center gap-4">
        <h1 className="font-headline text-headline-md text-on-surface">Can&apos;t open the editor</h1>
        <p className="font-body text-body-md text-on-surface-variant">{loadError}</p>
        <Link href="/trainer/launch" className="px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-md">
          Back to my courses
        </Link>
      </div>
    );
  }

  if (!course || !draft || !viewer) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full animate-pulse">
        <div className="h-10 w-72 bg-surface-container rounded mb-6" />
        <div className="h-72 bg-surface-container rounded-lg" />
      </div>
    );
  }

  const isAdmin = viewer.role === "ADMIN";
  const lessonCount = course.modules.reduce((n, m) => n + m.lessons.length, 0);
  const lessonsWithVideo = course.modules.reduce((n, m) => n + m.lessons.filter((l) => l.videoUrl).length, 0);
  const checklist = [
    { done: course.title.length >= 3, label: "Course name" },
    { done: course.priceCents >= 0 && course.subtitle.length >= 5, label: "Price and summary" },
    { done: !course.imageUrl.startsWith("/images/course-ai-workflow"), label: "Your own thumbnail" },
    { done: lessonCount > 0 && lessonsWithVideo === lessonCount, label: `Videos for every lesson (${lessonsWithVideo}/${lessonCount})` },
    { done: course.resources.length > 0, label: "At least one resource" },
  ];

  const onFileUploaded = (file: UploadedFile) => setCourse((c) => (c ? { ...c, files: [file, ...c.files] } : c));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-6 w-full">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="flex flex-col gap-2 min-w-0">
          <Link href="/trainer/launch" className="self-start inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
            All courses
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                course.published ? "bg-primary text-on-primary" : "bg-error-container text-on-error-container"
              }`}
            >
              {course.published ? "Live" : "Draft"}
            </span>
            <span className="font-mono text-mono-md text-primary tabular-nums">{formatPrice(course.priceCents)}</span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Trainer: {course.instructor.name} · {course._count.enrollments}{" "}
              {course._count.enrollments === 1 ? "learner" : "learners"}
            </span>
          </div>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
            {course.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href={`/courses/${course.slug}`}
            target="_blank"
            className="px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-primary font-label text-label-md hover:border-primary"
          >
            View course page
          </Link>
          <Link
            href={`/learn/${course.slug}`}
            target="_blank"
            className="px-3.5 py-2 rounded border border-outline-variant bg-surface-container-lowest text-primary font-label text-label-md hover:border-primary"
          >
            Preview lessons
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              patch(
                { published: !course.published },
                course.published ? "Course hidden from the catalog" : "Course launched! It's now in the catalog."
              )
            }
            className={`px-4 py-2 rounded font-label text-label-lg cursor-pointer disabled:opacity-60 ${
              course.published
                ? "border border-outline-variant text-on-surface hover:border-error hover:text-error"
                : "bg-primary text-on-primary hover:bg-primary-container"
            }`}
          >
            {course.published ? "Unpublish" : "Launch course"}
          </button>
        </div>
      </section>

      {/* Launch checklist */}
      <section className="flex flex-wrap gap-2" aria-label="Launch checklist">
        {checklist.map((c) => (
          <span
            key={c.label}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-label text-label-sm ${
              c.done ? "border-primary/40 text-primary bg-surface-container-low" : "border-outline-variant text-on-surface-variant"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {c.done ? "check_circle" : "radio_button_unchecked"}
            </span>
            {c.label}
          </span>
        ))}
      </section>

      {/* Tabs */}
      <div
        role="tablist"
        className="self-start inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded font-label text-label-lg transition-colors cursor-pointer ${
              tab === t.id ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-primary hover:bg-surface-container-low"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{t.icon}</span>
            {t.label}
            {t.id === "details" && dirty && <span className="w-2 h-2 rounded-full bg-tertiary" aria-label="unsaved changes" />}
          </button>
        ))}
      </div>

      {tab === "details" && (
        <Card
          title="Name, price and details"
          description="Everything learners see on the course page and in the catalog."
          icon="edit_note"
          actions={
            <>
              {dirty && (
                <SmallButton onClick={() => setDraft(toDraft(course))} icon="undo">
                  Discard
                </SmallButton>
              )}
              <SmallButton onClick={saveDetails} tone="primary" icon="save" disabled={!dirty || saving}>
                {saving ? "Saving…" : "Save changes"}
              </SmallButton>
            </>
          }
        >
          <FieldGrid>
            <TextField label="Course name" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} wide />
            <TextField
              label="Short summary"
              help="One line shown under the name and on course cards."
              value={draft.subtitle}
              maxLength={300}
              onChange={(v) => setDraft({ ...draft, subtitle: v })}
              wide
            />
            <TextArea
              label="Full description"
              value={draft.description}
              rows={5}
              onChange={(v) => setDraft({ ...draft, description: v })}
            />
            <div className="flex flex-col gap-1.5">
              <label htmlFor="launch-price" className="font-label text-label-md text-on-surface">
                Price (₹)
              </label>
              <span className="font-body text-body-sm text-on-surface-variant">0 makes the course free.</span>
              <div className="flex items-center rounded border border-outline-variant bg-surface-container-lowest focus-within:border-primary">
                <span className="px-3 font-body text-body-md text-on-surface-variant">₹</span>
                <input
                  id="launch-price"
                  type="number"
                  min={0}
                  step="1"
                  inputMode="decimal"
                  value={draft.price}
                  onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                  className="w-full border-0 bg-transparent px-2 py-2 font-body text-body-md text-on-surface focus:ring-0"
                />
              </div>
              <span className="font-body text-[12px] text-on-surface-variant">
                Shows as {Number.isFinite(Number(draft.price)) ? formatPrice(Math.round(Number(draft.price) * 100)) : "—"}
              </span>
            </div>
            <TextField label="Category" value={draft.category} maxLength={80} onChange={(v) => setDraft({ ...draft, category: v })} />
            <SelectField
              label="Level"
              value={draft.level}
              options={LEVELS.some((l) => l.value === draft.level) ? LEVELS : [...LEVELS, { value: draft.level, label: draft.level }]}
              onChange={(v) => setDraft({ ...draft, level: v })}
            />
            <TextField
              label="Total length"
              help='For example "6 hrs" or "4 weeks".'
              value={draft.durationLabel}
              maxLength={40}
              onChange={(v) => setDraft({ ...draft, durationLabel: v })}
            />
            <TextField
              label='"Updated" label'
              value={draft.updatedLabel}
              maxLength={60}
              onChange={(v) => setDraft({ ...draft, updatedLabel: v })}
            />
            <TextArea
              label="What you will learn"
              help="One point per line."
              value={draft.outcomes}
              rows={5}
              onChange={(v) => setDraft({ ...draft, outcomes: v })}
            />
            {isAdmin && (
              <div className="md:col-span-2">
                <Toggle
                  label="Feature on the home page"
                  description="Only Admins can change this."
                  checked={draft.featured}
                  onChange={(v) => setDraft({ ...draft, featured: v })}
                />
              </div>
            )}
          </FieldGrid>
        </Card>
      )}

      {tab === "media" && <MediaPanel course={course} saving={saving} patch={patch} onFileUploaded={onFileUploaded} />}

      {tab === "lessons" && <LessonsPanel course={course} reload={load} onFileUploaded={onFileUploaded} />}

      {tab === "resources" && (
        <ResourcesPanel course={course} reload={load} patch={patch} onFileUploaded={onFileUploaded} />
      )}

      {tab === "templates" && <TemplatesPanel course={course} />}

      {tab === "uploads" && <UploadsPanel course={course} viewer={viewer} reload={load} />}
    </div>
  );
}

// ── Thumbnail & videos ───────────────────────────────────────────────────────

function VideoPreview({ url }: { url: string }) {
  const embed = getVideoEmbed(url);
  if (embed.kind === "youtube" || embed.kind === "vimeo") {
    return (
      <iframe
        src={embed.src}
        title="Video preview"
        className="w-full aspect-video rounded border border-outline-variant bg-black"
        allow="accelerometer; encrypted-media; picture-in-picture"
        allowFullScreen
      />
    );
  }
  if (embed.kind === "video") {
    return <video src={embed.src} controls muted playsInline className="w-full aspect-video rounded border border-outline-variant bg-black" />;
  }
  return (
    <p className="font-body text-body-sm text-error">
      This link isn&apos;t a YouTube, Vimeo or uploaded video, so it can&apos;t be played.
    </p>
  );
}

function MediaPanel({
  course,
  saving,
  patch,
  onFileUploaded,
}: {
  course: LaunchCourse;
  saving: boolean;
  patch: (body: Record<string, unknown>, msg?: string) => Promise<boolean>;
  onFileUploaded: (f: UploadedFile) => void;
}) {
  const [pictureLink, setPictureLink] = useState("");
  const [previewLink, setPreviewLink] = useState(course.launch?.previewVideoUrl ?? "");
  const thumbVideo = course.launch?.thumbnailVideoUrl ?? "";
  const previewVideo = course.launch?.previewVideoUrl ?? "";
  const uploadedPictures = course.files.filter((f) => f.kind === "IMAGE");

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
      <Card
        title="Thumbnail picture"
        description="Shown on course cards, the course page and checkout. Best size: 1280 × 720 (16:9)."
        icon="image"
      >
        <div className="aspect-video w-full rounded-md overflow-hidden border border-outline-variant bg-surface-container">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={course.imageUrl} alt="Current thumbnail" className="w-full h-full object-cover" />
        </div>
        <div className="flex flex-wrap items-start gap-3">
          <UploadButton
            courseId={course.id}
            purpose="THUMBNAIL"
            kinds={["IMAGE"]}
            label="Upload a picture"
            tone="primary"
            onUploaded={async (f) => {
              onFileUploaded(f);
              await patch({ imageUrl: f.url }, "Thumbnail updated");
            }}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-md text-on-surface">Or pick one</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[...uploadedPictures.map((f) => ({ value: f.url, label: f.fileName })), ...BUILT_IN_PICTURES].map((opt) => {
              const selected = course.imageUrl === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={saving}
                  onClick={() => patch({ imageUrl: opt.value }, "Thumbnail updated")}
                  aria-pressed={selected}
                  className={`rounded-md overflow-hidden border text-left cursor-pointer ${
                    selected ? "border-primary ring-2 ring-primary/30" : "border-outline-variant hover:border-primary/60"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={opt.value} alt="" className="aspect-[16/10] w-full object-cover bg-surface-container" />
                  <span className="block px-2 py-1 font-label text-label-sm text-on-surface truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <div className="flex-1">
            <TextField
              label="Or paste a picture link"
              placeholder="https://…"
              value={pictureLink}
              maxLength={1000}
              onChange={setPictureLink}
            />
          </div>
          <SmallButton
            onClick={async () => {
              if (await patch({ imageUrl: pictureLink.trim() }, "Thumbnail updated")) setPictureLink("");
            }}
            disabled={!pictureLink.trim() || saving}
            tone="primary"
          >
            Use link
          </SmallButton>
        </div>
      </Card>

      <div className="flex flex-col gap-6">
        <Card
          title="Thumbnail video"
          description="Optional. A short silent clip (5–15 seconds) that loops on the course page in place of the picture."
          icon="movie"
        >
          {thumbVideo ? (
            <>
              <video src={thumbVideo} poster={course.imageUrl} autoPlay muted loop playsInline className="w-full aspect-video rounded border border-outline-variant bg-black object-cover" />
              <div className="flex flex-wrap gap-2">
                <SmallButton onClick={() => patch({ thumbnailVideoUrl: "" }, "Thumbnail video removed")} icon="close" tone="danger">
                  Stop using this video
                </SmallButton>
              </div>
            </>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">No thumbnail video. The picture is shown.</p>
          )}
          <UploadButton
            courseId={course.id}
            purpose="THUMBNAIL_VIDEO"
            kinds={["VIDEO"]}
            label={thumbVideo ? "Replace thumbnail video" : "Upload a short clip"}
            onUploaded={async (f) => {
              onFileUploaded(f);
              await patch({ thumbnailVideoUrl: f.url }, "Thumbnail video updated");
            }}
          />
        </Card>

        <Card
          title="Preview video"
          description="A trailer anyone can watch before buying. Paste a YouTube (Unlisted is fine) or Vimeo link, or upload a short clip."
          icon="smart_display"
        >
          {previewVideo && <VideoPreview url={previewVideo} />}
          <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
            <div className="flex-1">
              <TextField
                label="Video link"
                placeholder="https://youtu.be/…"
                value={previewLink}
                maxLength={1000}
                onChange={setPreviewLink}
              />
            </div>
            <SmallButton
              onClick={() => patch({ previewVideoUrl: previewLink.trim() }, previewLink.trim() ? "Preview video saved" : "Preview video removed")}
              disabled={saving || previewLink.trim() === previewVideo}
              tone="primary"
            >
              Save link
            </SmallButton>
          </div>
          <UploadButton
            courseId={course.id}
            purpose="PREVIEW_VIDEO"
            kinds={["VIDEO"]}
            label="Upload a short preview clip"
            onUploaded={async (f) => {
              onFileUploaded(f);
              if (await patch({ previewVideoUrl: f.url }, "Preview video updated")) setPreviewLink(f.url);
            }}
          />
        </Card>
      </div>
    </div>
  );
}

// ── Templates ────────────────────────────────────────────────────────────────

function TemplatesPanel({ course }: { course: LaunchCourse }) {
  const { showToast } = useApp();
  const [name, setName] = useState(`${course.title} template`);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveAsTemplate() {
    setBusy(true);
    try {
      const res = await fetch("/api/trainer/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, fromCourseId: course.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) showToast(json.error || "Couldn't save the template", "error");
      else showToast("Saved. Pick it under “Launch a new course”.", "success");
    } finally {
      setBusy(false);
    }
  }

  async function downloadTemplateFile() {
    // Save a temporary template on the server's format, then download it as JSON.
    const outcomes = safeJsonParse<string[]>(course.outcomesJson, []);
    const data = {
      subtitle: course.subtitle,
      description: course.description,
      category: course.category,
      level: course.level,
      priceCents: course.priceCents,
      durationLabel: course.durationLabel,
      imageUrl: course.imageUrl.startsWith("/api/files/") ? undefined : course.imageUrl,
      outcomes,
      resourcePageTitle: course.launch?.resourcePageTitle ?? undefined,
      resourcePageIntro: course.launch?.resourcePageIntro ?? undefined,
      modules: course.modules.map((m) => ({
        title: m.title,
        lessons: m.lessons.map((l) => ({ title: l.title, duration: l.duration, isFree: l.isFree, contentMd: l.contentMd })),
      })),
      resources: course.resources
        .filter((r) => !r.fileId)
        .map((r) => ({ kind: r.kind, title: r.title, body: r.body, url: r.url ?? undefined, isPublic: r.isPublic })),
    };
    const blob = new Blob([JSON.stringify({ skill365Template: 1, name, description, data }, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${course.slug}-template.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <Card
      title="Templates"
      description="Save this course's outline, price, outcomes and text resources as a template, so the next course starts ready-made. Uploaded videos and files are not copied."
      icon="dashboard_customize"
    >
      <FieldGrid>
        <TextField label="Template name" value={name} maxLength={120} onChange={setName} />
        <TextField label="Short description (optional)" value={description} maxLength={500} onChange={setDescription} />
      </FieldGrid>
      <div className="flex flex-wrap gap-2">
        <SmallButton onClick={saveAsTemplate} tone="primary" icon="bookmark_add" disabled={busy || name.trim().length < 2}>
          Save as template
        </SmallButton>
        <SmallButton onClick={downloadTemplateFile} icon="download">
          Download template file
        </SmallButton>
        <Link
          href="/trainer/launch"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-label-md border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">upload_file</span>
          Upload or manage templates
        </Link>
      </div>
      {course.launch?.templateName && (
        <p className="font-body text-body-sm text-on-surface-variant">
          This course was started from the “{course.launch.templateName}” template.
        </p>
      )}
    </Card>
  );
}

// ── Uploads (who uploaded what) ──────────────────────────────────────────────

function UploadsPanel({ course, viewer, reload }: { course: LaunchCourse; viewer: Viewer; reload: () => Promise<void> }) {
  const { showToast } = useApp();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const total = course.files.reduce((n, f) => n + f.sizeBytes, 0);

  function usedFor(f: UploadedFile): string {
    if (course.imageUrl === f.url) return "Thumbnail picture";
    if (course.launch?.thumbnailVideoUrl === f.url) return "Thumbnail video";
    if (course.launch?.previewVideoUrl === f.url) return "Preview video";
    const lesson = course.modules.flatMap((m) => m.lessons).find((l) => l.videoUrl === f.url);
    if (lesson) return `Lesson: ${lesson.title}`;
    const res = course.resources.find((r) => r.fileId === f.id);
    if (res) return `Resource: ${res.title}`;
    return "Not used";
  }

  async function remove(id: string) {
    const res = await fetch(`/api/trainer/files/${id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    setConfirmId(null);
    if (!res.ok) showToast(json.error || "Couldn't delete", "error");
    else {
      showToast("File deleted", "success");
      await reload();
    }
  }

  return (
    <Card
      title="Uploads"
      description={`Every file uploaded for this course and who uploaded it. ${course.files.length} ${course.files.length === 1 ? "file" : "files"} · ${formatBytes(total)} in total.`}
      icon="cloud_upload"
    >
      {course.files.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-variant">Nothing uploaded yet.</p>
      ) : (
        <div className="overflow-x-auto -mx-2">
          <table className="w-full text-left font-body text-body-sm">
            <thead>
              <tr className="text-on-surface-variant border-b border-outline-variant">
                <th className="px-2 py-2 font-label text-label-md">File</th>
                <th className="px-2 py-2 font-label text-label-md">Uploaded by</th>
                <th className="px-2 py-2 font-label text-label-md">When</th>
                <th className="px-2 py-2 font-label text-label-md">Used for</th>
                <th className="px-2 py-2 font-label text-label-md sr-only">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {course.files.map((f) => {
                const mine = f.uploadedById === viewer.id;
                return (
                  <tr key={f.id} className="align-top">
                    <td className="px-2 py-2.5">
                      <a href={f.url} target="_blank" rel="noreferrer" className="font-label text-label-md text-primary hover:underline break-all">
                        {f.fileName}
                      </a>
                      <div className="text-on-surface-variant">
                        {PURPOSE_LABELS[f.purpose] ?? f.purpose} · {formatBytes(f.sizeBytes)} · {f.isPublic ? "Public" : "Learners only"}
                      </div>
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="text-on-surface">{f.uploadedByName}{mine ? " (you)" : ""}</div>
                      <div className="text-on-surface-variant break-all">{f.uploadedByEmail}</div>
                    </td>
                    <td className="px-2 py-2.5 whitespace-nowrap text-on-surface-variant">
                      {new Date(f.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    </td>
                    <td className="px-2 py-2.5 text-on-surface-variant">{usedFor(f)}</td>
                    <td className="px-2 py-2.5 text-right whitespace-nowrap">
                      {confirmId === f.id ? (
                        <span className="inline-flex gap-1.5">
                          <SmallButton onClick={() => remove(f.id)} tone="danger" icon="delete">
                            Delete
                          </SmallButton>
                          <SmallButton onClick={() => setConfirmId(null)}>Keep</SmallButton>
                        </span>
                      ) : (
                        <SmallButton onClick={() => setConfirmId(f.id)} tone="danger" icon="delete" title="Delete file" />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
