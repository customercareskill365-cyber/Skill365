"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";
import { Card, FieldGrid, SmallButton, TextArea, TextField } from "@/components/admin/studio/fields";
import {
  RESOURCE_KINDS,
  RESOURCE_KIND_ICONS,
  RESOURCE_KIND_LABELS,
  formatBytes,
  type ResourceKind,
} from "@/lib/course-launch";
import { UploadButton } from "./UploadButton";
import type { LaunchCourse, LaunchResource } from "./types";
import type { UploadedFile } from "./uploadFile";

const selectClass =
  "w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-3 py-2 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary";

const KIND_HELP: Record<ResourceKind, string> = {
  NOTES: "Main notes for the course or a lesson.",
  EXTRA_NOTES: "Bonus reading, tips or deeper explanations.",
  SOURCE: "Articles, books, tools and references you used.",
  DOCUMENT: "PDF, Word, Excel or PowerPoint files to download.",
  TEMPLATE: "Templates learners can copy: upload a file or paste a Canva / Google Drive / Notion link.",
  LINK: "Any useful link.",
};

interface ResourceDraft {
  id?: string;
  kind: ResourceKind;
  title: string;
  body: string;
  url: string;
  fileId: string | null;
  lessonId: string;
  isPublic: boolean;
}

const EMPTY: ResourceDraft = { kind: "NOTES", title: "", body: "", url: "", fileId: null, lessonId: "", isPublic: false };

function fromResource(r: LaunchResource): ResourceDraft {
  return {
    id: r.id,
    kind: (RESOURCE_KINDS as readonly string[]).includes(r.kind) ? (r.kind as ResourceKind) : "NOTES",
    title: r.title,
    body: r.body,
    url: r.url ?? "",
    fileId: r.fileId,
    lessonId: r.lessonId ?? "",
    isPublic: r.isPublic,
  };
}

export function ResourcesPanel({
  course,
  reload,
  patch,
  onFileUploaded,
}: {
  course: LaunchCourse;
  reload: () => Promise<void>;
  patch: (body: Record<string, unknown>, msg?: string) => Promise<boolean>;
  onFileUploaded: (f: UploadedFile) => void;
}) {
  const { showToast } = useApp();
  const [draft, setDraft] = useState<ResourceDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [pageTitle, setPageTitle] = useState(course.launch?.resourcePageTitle ?? "");
  const [pageIntro, setPageIntro] = useState(course.launch?.resourcePageIntro ?? "");

  const lessons = course.modules.flatMap((m) => m.lessons.map((l) => ({ id: l.id, title: `${m.title} › ${l.title}` })));
  const filesById = new Map(course.files.map((f) => [f.id, f]));

  async function saveDraft() {
    if (!draft) return;
    setSaving(true);
    const body = {
      courseId: course.id,
      kind: draft.kind,
      title: draft.title,
      body: draft.body,
      url: draft.url.trim(),
      fileId: draft.fileId,
      lessonId: draft.lessonId || null,
      isPublic: draft.isPublic,
    };
    const res = await fetch(draft.id ? `/api/trainer/resources/${draft.id}` : "/api/trainer/resources", {
      method: draft.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return showToast(json.error || "Couldn't save the resource", "error");
    showToast(draft.id ? "Resource updated" : "Resource added", "success");
    setDraft(null);
    await reload();
  }

  async function remove(id: string) {
    const res = await fetch(`/api/trainer/resources/${id}`, { method: "DELETE" });
    setConfirmDelete(null);
    if (!res.ok) return showToast("Couldn't delete the resource", "error");
    showToast("Resource removed", "success");
    await reload();
  }

  const grouped = RESOURCE_KINDS.map((k) => ({ kind: k, items: course.resources.filter((r) => r.kind === k) })).filter(
    (g) => g.items.length > 0
  );
  const draftFile = draft?.fileId ? filesById.get(draft.fileId) : null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-7 flex flex-col gap-6">
        <Card
          title="Resource page"
          description="Every course gets its own resource page. Learners who bought the course see everything; others only see items marked “Visible to everyone”."
          icon="library_books"
          actions={
            <Link
              href={`/courses/${course.slug}/resources`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-label-md border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">open_in_new</span>
              Open resource page
            </Link>
          }
        >
          <FieldGrid>
            <TextField label="Page title" placeholder={`${course.title}: resources`} value={pageTitle} maxLength={150} onChange={setPageTitle} wide />
            <TextArea label="Intro text" value={pageIntro} rows={3} maxLength={3000} onChange={setPageIntro} />
          </FieldGrid>
          <div>
            <SmallButton
              tone="primary"
              icon="save"
              onClick={() => patch({ resourcePageTitle: pageTitle, resourcePageIntro: pageIntro }, "Resource page saved")}
              disabled={
                pageTitle === (course.launch?.resourcePageTitle ?? "") && pageIntro === (course.launch?.resourcePageIntro ?? "")
              }
            >
              Save page text
            </SmallButton>
          </div>
        </Card>

        <Card
          title="Resources"
          description={`${course.resources.length} items: notes, extra notes, sources, documents, templates and links.`}
          icon="folder_open"
          actions={
            <SmallButton tone="primary" icon="add" onClick={() => setDraft({ ...EMPTY })}>
              Add resource
            </SmallButton>
          }
        >
          {grouped.length === 0 && (
            <p className="font-body text-body-md text-on-surface-variant">No resources yet. Press “Add resource” to start.</p>
          )}
          {grouped.map((g) => (
            <section key={g.kind} className="flex flex-col gap-2">
              <h3 className="inline-flex items-center gap-1.5 font-title text-title-sm text-on-surface">
                <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                  {RESOURCE_KIND_ICONS[g.kind]}
                </span>
                {RESOURCE_KIND_LABELS[g.kind]}
              </h3>
              <ul className="flex flex-col gap-2">
                {g.items.map((r) => {
                  const lesson = lessons.find((l) => l.id === r.lessonId);
                  return (
                    <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 p-3 rounded-md border border-outline-variant">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-label text-label-lg text-on-surface">{r.title}</span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {r.isPublic ? "Visible to everyone" : "Learners only"}
                          {lesson ? ` · ${lesson.title}` : ""}
                          {r.file ? ` · ${r.file.fileName} (${formatBytes(r.file.sizeBytes)})` : ""}
                          {r.url ? " · link" : ""} · added by {r.createdByName}
                        </span>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <SmallButton icon="edit" onClick={() => setDraft(fromResource(r))}>
                          Edit
                        </SmallButton>
                        {confirmDelete === r.id ? (
                          <>
                            <SmallButton tone="danger" icon="delete" onClick={() => remove(r.id)}>
                              Delete
                            </SmallButton>
                            <SmallButton onClick={() => setConfirmDelete(null)}>Keep</SmallButton>
                          </>
                        ) : (
                          <SmallButton tone="danger" icon="delete" title="Delete resource" onClick={() => setConfirmDelete(r.id)} />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </Card>
      </div>

      <div className="xl:col-span-5">
        {draft ? (
          <Card title={draft.id ? "Edit resource" : "Add a resource"} icon={RESOURCE_KIND_ICONS[draft.kind]}>
            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Type</span>
                <select
                  className={selectClass}
                  value={draft.kind}
                  onChange={(e) => setDraft({ ...draft, kind: e.target.value as ResourceKind })}
                >
                  {RESOURCE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {RESOURCE_KIND_LABELS[k]}
                    </option>
                  ))}
                </select>
                <span className="font-body text-body-sm text-on-surface-variant">{KIND_HELP[draft.kind]}</span>
              </label>
              <TextField label="Title" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
              <TextArea
                label="Text (optional)"
                help="Write notes here. Line breaks are kept."
                rows={6}
                maxLength={20000}
                value={draft.body}
                onChange={(v) => setDraft({ ...draft, body: v })}
              />
              <TextField
                label="Link (optional)"
                placeholder="https://…"
                maxLength={1000}
                value={draft.url}
                onChange={(v) => setDraft({ ...draft, url: v })}
              />
              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">File (optional)</span>
                {draftFile ? (
                  <div className="flex flex-wrap items-center gap-2 font-body text-body-sm text-on-surface">
                    <a href={draftFile.url} target="_blank" rel="noreferrer" className="text-primary hover:underline break-all">
                      {draftFile.fileName}
                    </a>
                    <span className="text-on-surface-variant">
                      {formatBytes(draftFile.sizeBytes)} · uploaded by {draftFile.uploadedByName}
                    </span>
                    <SmallButton icon="close" onClick={() => setDraft({ ...draft, fileId: null })}>
                      Remove
                    </SmallButton>
                  </div>
                ) : (
                  <UploadButton
                    courseId={course.id}
                    purpose="RESOURCE"
                    kinds={["DOCUMENT", "IMAGE", "VIDEO"]}
                    label="Upload a file"
                    onUploaded={(f) => {
                      onFileUploaded(f);
                      setDraft((d) => (d ? { ...d, fileId: f.id, title: d.title || f.fileName.replace(/\.[^.]+$/, "") } : d));
                    }}
                  />
                )}
              </div>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">Lesson (optional)</span>
                <select className={selectClass} value={draft.lessonId} onChange={(e) => setDraft({ ...draft, lessonId: e.target.value })}>
                  <option value="">Whole course</option>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="inline-flex items-center gap-2 font-body text-body-md text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isPublic}
                  onChange={(e) => setDraft({ ...draft, isPublic: e.target.checked })}
                  className="rounded border-outline-variant text-primary"
                />
                Visible to everyone (a free sample before buying)
              </label>
              <div className="flex gap-2">
                <SmallButton tone="primary" icon="save" onClick={saveDraft} disabled={saving || !draft.title.trim()}>
                  {saving ? "Saving…" : draft.id ? "Save resource" : "Add resource"}
                </SmallButton>
                <SmallButton onClick={() => setDraft(null)}>Cancel</SmallButton>
              </div>
            </div>
          </Card>
        ) : (
          <Card title="Tips" icon="lightbulb">
            <ul className="list-disc pl-5 flex flex-col gap-1.5 font-body text-body-md text-on-surface-variant">
              <li>Keep big files (over 20 MB) in Google Drive and paste the share link instead.</li>
              <li>Mark one or two items “Visible to everyone” as a free sample. It helps people decide to buy.</li>
              <li>Tie notes to a lesson so learners find them next to the video.</li>
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}
