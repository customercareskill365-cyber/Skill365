"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";
import { getVideoEmbed } from "@/lib/format";
import { saveUrlsForOffline } from "@/components/pwa/PwaManager";

interface LessonQuestion {
  id: string;
  body: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  author: { name: string; role: string };
  responder: { name: string; title: string | null } | null;
}

interface LessonItem {
  id: string;
  title: string;
  duration: string;
  videoUrl: string | null;
  contentMd: string;
  takeaways: string | null;
  resourceName: string | null;
  isFree: boolean;
  sortOrder: number;
  questions: LessonQuestion[];
}

interface ModuleItem {
  id: string;
  title: string;
  icon: string;
  durationLabel: string;
  lessons: LessonItem[];
}

export function LessonPlayerClient({
  course,
  initialCompletedIds,
  initialEnrolled,
  initialCertificateCode,
  initialLessonId,
}: {
  course: {
    id: string;
    slug: string;
    title: string;
    category: string;
    imageUrl: string;
    instructor: { name: string; title: string | null; avatarUrl: string | null };
    modules: ModuleItem[];
  };
  initialCompletedIds: string[];
  initialEnrolled: boolean;
  initialCertificateCode: string | null;
  initialLessonId?: string;
}) {
  const { user, showToast } = useApp();
  const flatLessons = useMemo(
    () =>
      course.modules.flatMap((m) =>
        m.lessons.map((l) => ({ ...l, moduleTitle: m.title }))
      ),
    [course.modules]
  );

  const defaultLesson =
    flatLessons.find((l) => l.id === initialLessonId) ||
    flatLessons.find((l) => !initialCompletedIds.includes(l.id)) ||
    flatLessons[0];

  const [activeLessonId, setActiveLessonId] = useState<string>(defaultLesson?.id || "");
  const [completedIds, setCompletedIds] = useState<string[]>(initialCompletedIds);
  const [certificateCode, setCertificateCode] = useState<string | null>(
    initialCertificateCode
  );
  const [toggling, setToggling] = useState(false);
  const [offlineSaved, setOfflineSaved] = useState(false);

  const [questionText, setQuestionText] = useState("");
  const [postingQuestion, setPostingQuestion] = useState(false);
  const [localQuestions, setLocalQuestions] = useState<Record<string, LessonQuestion[]>>({});

  const activeLesson =
    flatLessons.find((l) => l.id === activeLessonId) || flatLessons[0];
  const activeIdx = flatLessons.findIndex((l) => l.id === activeLesson?.id);
  const prevLesson = activeIdx > 0 ? flatLessons[activeIdx - 1] : null;
  const nextLesson =
    activeIdx >= 0 && activeIdx < flatLessons.length - 1
      ? flatLessons[activeIdx + 1]
      : null;

  const canAccessLesson = initialEnrolled || Boolean(activeLesson?.isFree);
  const isCompleted = activeLesson ? completedIds.includes(activeLesson.id) : false;
  const progressPercent =
    flatLessons.length > 0
      ? Math.round((completedIds.length / flatLessons.length) * 100)
      : 0;

  const videoEmbed = getVideoEmbed(activeLesson?.videoUrl);
  const lessonQuestions = activeLesson
    ? localQuestions[activeLesson.id] ?? activeLesson.questions
    : [];

  async function handleToggleComplete() {
    if (!activeLesson || !user || !initialEnrolled) return;
    setToggling(true);
    try {
      const res = await fetch("/api/learn/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: activeLesson.id,
          completed: !isCompleted,
        }),
      });
      const data = (await res.json()) as {
        completedLessonIds?: string[];
        certificateCode?: string | null;
        error?: string;
      };
      if (res.ok && data.completedLessonIds) {
        setCompletedIds(data.completedLessonIds);
        if (data.certificateCode) {
          setCertificateCode(data.certificateCode);
        }
        showToast(
          !isCompleted
            ? data.certificateCode && !certificateCode
              ? "Course 100% completed! Verified certificate issued."
              : "Lesson marked complete"
            : "Lesson unmarked"
        );
      } else {
        showToast(data.error || "Unable to update progress");
      }
    } finally {
      setToggling(false);
    }
  }

  async function handleSaveOffline() {
    const ok = await saveUrlsForOffline([
      `/learn/${course.slug}`,
      `/api/learn/${course.slug}`,
      course.imageUrl,
    ]);
    if (ok) {
      setOfflineSaved(true);
      showToast("Course notes & syllabus saved for offline study");
    }
  }

  async function handlePostQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!activeLesson || !questionText.trim()) return;
    setPostingQuestion(true);
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lessonId: activeLesson.id,
          body: questionText.trim(),
        }),
      });
      const data = (await res.json()) as { question?: LessonQuestion; error?: string };
      if (res.ok && data.question) {
        setLocalQuestions((prev) => ({
          ...prev,
          [activeLesson.id]: [data.question!, ...(prev[activeLesson.id] ?? activeLesson.questions)],
        }));
        setQuestionText("");
        showToast("Question posted to Trainer Q&A Inbox");
      } else {
        showToast(data.error || "Sign in to post a question");
      }
    } finally {
      setPostingQuestion(false);
    }
  }

  if (!activeLesson) return null;

  const takeawaysList = (activeLesson.takeaways || "")
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6 w-full">
      {/* Top Breadcrumb + Progress Bar */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-body-sm">
            <Link
              href={
                user?.role === "TRAINER" || user?.role === "ADMIN"
                  ? "/trainer"
                  : "/dashboard"
              }
              className="text-primary font-label hover:underline"
            >
              {user?.role === "TRAINER" || user?.role === "ADMIN"
                ? "Trainer Studio"
                : "Dashboard"}
            </Link>
            <span className="text-on-surface-variant">/</span>
            <Link
              href={`/courses/${course.slug}`}
              className="text-on-surface-variant hover:text-primary"
            >
              {course.title}
            </Link>
          </div>
          <h1 className="font-headline text-headline-sm sm:text-headline-md text-on-surface">
            {activeLesson.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSaveOffline}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant bg-surface-container-low text-primary hover:border-primary font-label text-label-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {offlineSaved ? "offline_pin" : "download_for_offline"}
            </span>
            <span>{offlineSaved ? "Saved Offline" : "Save Offline"}</span>
          </button>

          {certificateCode && (
            <Link
              href={`/certificates/${certificateCode}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                workspace_premium
              </span>
              View Certificate
            </Link>
          )}
        </div>
      </div>

      {/* Main 2-Column Player Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Video / Lesson Stage */}
          <div className="bg-dark-surface border border-dark-outline-variant rounded-lg overflow-hidden shadow-sm">
            {!canAccessLesson ? (
              <div className="aspect-video flex flex-col items-center justify-center p-8 text-center gap-4 text-white">
                <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-dark-surface-high text-dark-primary">
                  <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                    lock
                  </span>
                </span>
                <div className="max-w-md flex flex-col gap-1.5">
                  <h2 className="font-headline text-headline-sm">
                    Enroll to Unlock Full Lesson
                  </h2>
                  <p className="font-body text-body-md text-dark-on-surface-variant">
                    Free preview lessons in Module 1 are open to everyone. Complete prototype enrollment to unlock all {flatLessons.length} lessons and your verified certificate.
                  </p>
                </div>
                <Link
                  href={`/courses/${course.slug}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg"
                >
                  Enroll in {course.title}
                </Link>
              </div>
            ) : videoEmbed.kind === "youtube" || videoEmbed.kind === "vimeo" ? (
              <iframe
                src={videoEmbed.src}
                title={activeLesson.title}
                className="w-full aspect-video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : videoEmbed.kind === "video" ? (
              <video src={videoEmbed.src} controls className="w-full aspect-video bg-black" />
            ) : (
              <div className="relative aspect-video bg-gradient-to-br from-[#0C0E16] via-[#1A1B23] to-[#002682] p-6 sm:p-10 flex flex-col justify-between text-white">
                <div className="flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 font-label text-label-sm text-[#CAD3FF]">
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      play_circle
                    </span>
                    Interactive HD Module Walkthrough
                  </span>
                  <span className="font-mono text-mono-md text-[#CAD3FF] tabular-nums">
                    {activeLesson.duration}
                  </span>
                </div>

                <div className="my-auto flex flex-col gap-3 max-w-2xl">
                  <span className="font-label text-label-md text-[#B7C4FF]">
                    {activeLesson.moduleTitle}
                  </span>
                  <h2 className="font-headline text-headline-md sm:text-headline-lg text-white text-balance">
                    {activeLesson.title}
                  </h2>
                  <p className="font-body text-body-md text-[#C4C5D7] line-clamp-2">
                    Instructor: {course.instructor.name} · {course.category}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/15">
                  <span className="font-body text-body-sm text-[#C4C5D7]">
                    {initialEnrolled
                      ? "Review the structured notes & starter worksheet below, then mark complete."
                      : "Free preview mode — enroll to track progress & earn your certificate."}
                  </span>
                  <a
                    href={`/api/downloads/${course.slug}?lessonId=${activeLesson.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-white text-[#0037B0] font-label text-label-md hover:bg-[#CAD3FF]"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      download
                    </span>
                    Starter Worksheet
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Action Bar: Prev / Mark Complete / Next */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!prevLesson}
                onClick={() => prevLesson && setActiveLessonId(prevLesson.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary font-label text-label-md disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  chevron_left
                </span>
                Previous
              </button>
              <button
                type="button"
                disabled={!nextLesson}
                onClick={() => nextLesson && setActiveLessonId(nextLesson.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary font-label text-label-md disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Next
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  chevron_right
                </span>
              </button>
            </div>

            {initialEnrolled && (
              <button
                type="button"
                disabled={toggling}
                onClick={handleToggleComplete}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded font-label text-label-lg transition-colors cursor-pointer ${
                  isCompleted
                    ? "bg-surface-container-low text-primary border border-primary"
                    : "bg-primary text-on-primary hover:bg-primary-container"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {isCompleted ? "check_circle" : "radio_button_unchecked"}
                </span>
                {toggling
                  ? "Saving..."
                  : isCompleted
                  ? "Completed"
                  : "Mark Lesson Complete"}
              </button>
            )}
          </div>

          {/* Lesson Takeaways & Notes */}
          {canAccessLesson && (
            <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-6">
              {takeawaysList.length > 0 && (
                <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-2.5">
                  <h3 className="font-title text-title-md text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                      checklist
                    </span>
                    Key Takeaways
                  </h3>
                  <ul className="flex flex-col gap-1.5">
                    {takeawaysList.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 font-body text-body-md text-on-surface-variant"
                      >
                        <span className="text-primary font-bold">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-col gap-3">
                <h3 className="font-headline text-headline-sm text-on-surface">
                  Lesson Guide &amp; Implementation Notes
                </h3>
                <div className="flex flex-col gap-3">
                  {renderLessonNotes(activeLesson.contentMd)}
                </div>
              </div>
            </section>
          )}

          {/* Student Q&A Section */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-headline text-headline-sm text-on-surface">
                Student Q&amp;A ({lessonQuestions.length})
              </h3>
              <span className="font-body text-body-sm text-on-surface-variant">
                Answered by {course.instructor.name}
              </span>
            </div>

            {user ? (
              <form onSubmit={handlePostQuestion} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Ask a question about this lesson..."
                  className="flex-1 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                />
                <button
                  type="submit"
                  disabled={postingQuestion || !questionText.trim()}
                  className="px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer disabled:opacity-50"
                >
                  {postingQuestion ? "Posting..." : "Ask Trainer"}
                </button>
              </form>
            ) : (
              <p className="font-body text-body-sm text-on-surface-variant">
                <Link href="/signin" className="text-primary font-label hover:underline">
                  Sign in
                </Link>{" "}
                to ask questions and see personalized replies.
              </p>
            )}

            <div className="flex flex-col gap-3">
              {lessonQuestions.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-variant">
                  No questions on this lesson yet. Ask the first one above!
                </p>
              ) : (
                lessonQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-title text-title-md text-on-surface">
                        {q.author.name}
                      </span>
                      <span className="font-label text-[11px] px-2 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface-variant">
                        {q.answer ? "Answered" : "Pending Trainer Reply"}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-on-surface">{q.body}</p>
                    {q.answer && (
                      <div className="mt-1 pl-3 border-l-2 border-primary flex flex-col gap-1">
                        <span className="font-label text-label-sm text-primary">
                          {q.responder?.name || course.instructor.name} (Trainer)
                        </span>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {q.answer}
                        </p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Sidebar: Course Progress & Syllabus */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
          <div className="p-5 bg-surface-container-low border-b border-outline-variant flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-title text-title-md text-on-surface">Course Syllabus</span>
              <span className="font-mono text-mono-md text-primary tabular-nums">
                {progressPercent}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {completedIds.length} of {flatLessons.length} lessons completed
            </span>
          </div>

          <div className="max-h-[70vh] overflow-y-auto divide-y divide-outline-variant">
            {course.modules.map((mod) => (
              <div key={mod.id} className="flex flex-col">
                <div className="px-4 py-3 bg-surface-container-low/60 font-title text-title-md text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                    {mod.icon}
                  </span>
                  <span className="text-[14px]">{mod.title}</span>
                </div>
                <ul className="divide-y divide-outline-variant">
                  {mod.lessons.map((l) => {
                    const active = l.id === activeLesson.id;
                    const done = completedIds.includes(l.id);
                    const locked = !initialEnrolled && !l.isFree;
                    return (
                      <li key={l.id}>
                        <button
                          type="button"
                          onClick={() => setActiveLessonId(l.id)}
                          className={`w-full px-4 py-3 text-left flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                            active
                              ? "bg-surface-container-low border-l-4 border-primary"
                              : "hover:bg-surface-container-low/50"
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className={`material-symbols-outlined text-[18px] mt-0.5 shrink-0 ${
                                done
                                  ? "text-primary"
                                  : locked
                                  ? "text-on-surface-variant"
                                  : "text-primary"
                              }`}
                              aria-hidden="true"
                            >
                              {done
                                ? "check_circle"
                                : locked
                                ? "lock"
                                : "play_circle"}
                            </span>
                            <span
                              className={`font-body text-body-sm ${
                                active ? "font-semibold text-primary" : "text-on-surface"
                              }`}
                            >
                              {l.title}
                            </span>
                          </div>
                          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums shrink-0">
                            {l.duration}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const segments = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return segments.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-on-surface">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-surface-container-low border border-outline-variant font-mono text-[13px] text-primary"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderLessonNotes(md: string): React.ReactNode {
  const normalized = md
    .replace(/\*\*Student Q&A\*\*\s+tab below/gi, "**Student Q&A** section below")
    .replace(/Student Q&A tab below/gi, "Student Q&A section below");

  const lines = normalized.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith("### ")) {
      blocks.push(
        <h4
          key={`h3-${i}`}
          className="font-title text-title-md text-on-surface pt-2 first:pt-0"
        >
          {renderInlineMarkdown(trimmed.slice(4))}
        </h4>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith("## ")) {
      blocks.push(
        <h4
          key={`h2-${i}`}
          className="font-headline text-headline-sm text-on-surface pt-2 first:pt-0"
        >
          {renderInlineMarkdown(trimmed.slice(3))}
        </h4>
      );
      i++;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul
          key={`ul-${startIdx}`}
          className="list-disc pl-5 space-y-1.5 font-body text-body-md text-on-surface-variant leading-relaxed"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      const startIdx = i;
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol
          key={`ol-${startIdx}`}
          className="list-decimal pl-5 space-y-1.5 font-body text-body-md text-on-surface-variant leading-relaxed"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    const paraLines: string[] = [];
    const startIdx = i;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("## ") &&
      !lines[i].trim().startsWith("### ") &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p
        key={`p-${startIdx}`}
        className="font-body text-body-md text-on-surface-variant leading-relaxed"
      >
        {renderInlineMarkdown(paraLines.join(" "))}
      </p>
    );
  }

  return blocks;
}
