"use client";

import React, { useState } from "react";
import { useApp } from "@/components/providers/AppProviders";
import { Card, SmallButton } from "@/components/admin/studio/fields";
import { getVideoEmbed } from "@/lib/format";
import { UploadButton } from "./UploadButton";
import type { LaunchCourse, LaunchLesson } from "./types";
import type { UploadedFile } from "./uploadFile";

const inputClass =
  "w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-3 py-2 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary";

async function send(url: string, method: string, body: unknown): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, error: json.error };
}

function videoLabel(url: string | null): { text: string; ok: boolean } {
  if (!url) return { text: "No video yet", ok: false };
  const e = getVideoEmbed(url);
  if (e.kind === "youtube") return { text: "YouTube video", ok: true };
  if (e.kind === "vimeo") return { text: "Vimeo video", ok: true };
  if (e.kind === "video") return { text: url.startsWith("/api/files/") ? "Uploaded clip" : "Video file", ok: true };
  return { text: "Link not recognised", ok: false };
}

function LessonRow({
  course,
  lesson,
  reload,
  onFileUploaded,
}: {
  course: LaunchCourse;
  lesson: LaunchLesson;
  reload: () => Promise<void>;
  onFileUploaded: (f: UploadedFile) => void;
}) {
  const { showToast } = useApp();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(lesson.title);
  const [duration, setDuration] = useState(lesson.duration);
  const [videoUrl, setVideoUrl] = useState(lesson.videoUrl ?? "");
  const [notes, setNotes] = useState(lesson.contentMd);
  const [isFree, setIsFree] = useState(lesson.isFree);
  const [saving, setSaving] = useState(false);
  const status = videoLabel(lesson.videoUrl);

  async function save(overrides: Partial<{ videoUrl: string }> = {}) {
    setSaving(true);
    const r = await send(`/api/trainer/lessons/${lesson.id}`, "PATCH", {
      title,
      duration,
      videoUrl: overrides.videoUrl ?? videoUrl.trim(),
      contentMd: notes,
      isFree,
    });
    setSaving(false);
    if (!r.ok) {
      showToast(r.error || "Couldn't save the lesson", "error");
      return;
    }
    showToast("Lesson saved", "success");
    await reload();
  }

  return (
    <li className="border border-outline-variant rounded-md bg-surface-container-lowest">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
            {open ? "expand_less" : "expand_more"}
          </span>
          <span className="font-title text-title-sm text-on-surface truncate">{lesson.title}</span>
          {lesson.isFree && (
            <span className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant font-label text-[11px] text-primary">
              Free preview
            </span>
          )}
        </span>
        <span className={`shrink-0 inline-flex items-center gap-1 font-label text-label-sm ${status.ok ? "text-primary" : "text-on-surface-variant"}`}>
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {status.ok ? "smart_display" : "videocam_off"}
          </span>
          {status.text}
        </span>
      </button>

      {open && (
        <div className="px-4 pb-4 flex flex-col gap-3 border-t border-outline-variant pt-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <label className="sm:col-span-3 flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Lesson title</span>
              <input className={inputClass} value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Length</span>
              <input className={inputClass} value={duration} maxLength={20} placeholder="12:30" onChange={(e) => setDuration(e.target.value)} />
            </label>
          </div>

          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Video</span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Paste a YouTube link (upload full lessons to YouTube as Unlisted), or upload a short clip.
            </span>
            <div className="flex flex-col sm:flex-row gap-2 sm:items-start">
              <input
                className={inputClass}
                value={videoUrl}
                maxLength={1000}
                placeholder="https://youtu.be/…"
                onChange={(e) => setVideoUrl(e.target.value)}
              />
              <UploadButton
                courseId={course.id}
                purpose="LESSON_VIDEO"
                kinds={["VIDEO"]}
                label="Upload short video"
                onUploaded={async (f) => {
                  onFileUploaded(f);
                  setVideoUrl(f.url);
                  await save({ videoUrl: f.url });
                }}
              />
            </div>
            {videoUrl.trim() && getVideoEmbed(videoUrl).kind === "interactive" && (
              <span className="font-body text-body-sm text-error">
                This isn&apos;t a YouTube, Vimeo or video file link, so learners won&apos;t see a player.
              </span>
            )}
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Lesson notes</span>
            <textarea className={`${inputClass} resize-y`} rows={5} value={notes} maxLength={20000} onChange={(e) => setNotes(e.target.value)} />
          </label>

          <label className="inline-flex items-center gap-2 font-body text-body-md text-on-surface cursor-pointer">
            <input type="checkbox" checked={isFree} onChange={(e) => setIsFree(e.target.checked)} className="rounded border-outline-variant text-primary" />
            Free preview (anyone can watch this lesson)
          </label>

          <div className="flex flex-wrap gap-2">
            <SmallButton onClick={() => save()} tone="primary" icon="save" disabled={saving || title.trim().length < 2}>
              {saving ? "Saving…" : "Save lesson"}
            </SmallButton>
            {lesson.videoUrl && (
              <a
                href={`/learn/${course.slug}?lesson=${lesson.id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-label-md border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary"
              >
                Watch in player
              </a>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

export function LessonsPanel({
  course,
  reload,
  onFileUploaded,
}: {
  course: LaunchCourse;
  reload: () => Promise<void>;
  onFileUploaded: (f: UploadedFile) => void;
}) {
  const { showToast } = useApp();
  const [newModule, setNewModule] = useState("");
  const [newLesson, setNewLesson] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function addModule() {
    setBusy(true);
    const r = await send("/api/trainer/modules", "POST", { courseId: course.id, title: newModule.trim() });
    setBusy(false);
    if (!r.ok) return showToast(r.error || "Module titles need at least 3 characters", "error");
    setNewModule("");
    await reload();
  }

  async function addLesson(moduleId: string) {
    const title = (newLesson[moduleId] || "").trim();
    setBusy(true);
    const r = await send("/api/trainer/lessons", "POST", {
      moduleId,
      title,
      duration: "10:00",
      contentMd: `### ${title}\n\nAdd the lesson notes here.`,
    });
    setBusy(false);
    if (!r.ok) return showToast(r.error || "Couldn't add the lesson", "error");
    setNewLesson((p) => ({ ...p, [moduleId]: "" }));
    await reload();
  }

  return (
    <Card
      title="Lessons and videos"
      description="Add a video link or a short uploaded clip to every lesson. To reorder or delete lessons, use Edit Curriculum in the Trainer Portal."
      icon="play_lesson"
    >
      <div className="flex flex-col gap-5">
        {course.modules.map((m) => (
          <section key={m.id} className="flex flex-col gap-2">
            <h3 className="font-title text-title-md text-on-surface">{m.title}</h3>
            <ul className="flex flex-col gap-2">
              {m.lessons.map((l) => (
                <LessonRow
                  key={`${l.id}-${l.videoUrl}-${l.title}`}
                  course={course}
                  lesson={l}
                  reload={reload}
                  onFileUploaded={onFileUploaded}
                />
              ))}
            </ul>
            <div className="flex gap-2">
              <input
                className={inputClass}
                placeholder="New lesson title"
                value={newLesson[m.id] || ""}
                maxLength={200}
                onChange={(e) => setNewLesson((p) => ({ ...p, [m.id]: e.target.value }))}
              />
              <SmallButton onClick={() => addLesson(m.id)} icon="add" disabled={busy || (newLesson[m.id] || "").trim().length < 2}>
                Add lesson
              </SmallButton>
            </div>
          </section>
        ))}
        <div className="flex gap-2 pt-3 border-t border-outline-variant">
          <input
            className={inputClass}
            placeholder="New module title, e.g. Module 2: Core skills"
            value={newModule}
            maxLength={200}
            onChange={(e) => setNewModule(e.target.value)}
          />
          <SmallButton onClick={addModule} tone="primary" icon="add" disabled={busy || newModule.trim().length < 3}>
            Add module
          </SmallButton>
        </div>
      </div>
    </Card>
  );
}
