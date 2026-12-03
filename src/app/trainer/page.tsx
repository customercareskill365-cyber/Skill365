"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WebinarStatus } from "@prisma/client";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";

interface TrainerLesson {
  id: string;
  title: string;
  duration: string;
  videoUrl: string | null;
  contentMd: string;
  isFree: boolean;
}

interface TrainerModule {
  id: string;
  title: string;
  durationLabel: string;
  lessons: TrainerLesson[];
}

interface TrainerCourse {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  level: string;
  priceCents: number;
  lessonCountLabel: string;
  published: boolean;
  modules: TrainerModule[];
  _count: { enrollments: number };
}

interface TrainerWebinar {
  id: string;
  slug: string;
  title: string;
  description: string;
  dateLabel: string;
  priceCents: number;
  seatsTotal: number;
  seatsBooked: number;
  meetingUrl: string;
  status: WebinarStatus;
  _count: { registrations: number };
}

interface TrainerQuestion {
  id: string;
  body: string;
  answer: string | null;
  createdAt: string;
  author: { name: string; email: string };
  responder: { name: string } | null;
  lesson: {
    id: string;
    title: string;
    module: { course: { title: string; slug: string } };
  } | null;
  webinar: { id: string; title: string; slug: string } | null;
}

interface TrainerOverview {
  courses: TrainerCourse[];
  webinars: TrainerWebinar[];
  questions: TrainerQuestion[];
}

export default function TrainerPortalPage() {
  const router = useRouter();
  const { user, authLoading, showToast } = useApp();
  const [data, setData] = useState<TrainerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [activeTab, setActiveTab] = useState<"courses" | "webinars" | "qa">("courses");

  // Course creation state
  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [newCourseSubtitle, setNewCourseSubtitle] = useState("");
  const [newCourseCategory, setNewCourseCategory] = useState("AI & Automation");
  const [newCoursePrice, setNewCoursePrice] = useState("79");
  const [creatingCourse, setCreatingCourse] = useState(false);

  // Module / Lesson editor state
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null);
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [targetModuleId, setTargetModuleId] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonDuration, setLessonDuration] = useState("18:00");
  const [lessonVideoUrl, setLessonVideoUrl] = useState("");
  const [lessonNotes, setLessonNotes] = useState("");

  // Webinar creation state
  const [webinarTitle, setWebinarTitle] = useState("");
  const [webinarDesc, setWebinarDesc] = useState("");
  const [webinarDateLabel, setWebinarDateLabel] = useState("Dec 28, 2026 · 1:00 PM EST");
  const [webinarPrice, setWebinarPrice] = useState("0");
  const [webinarUrl, setWebinarUrl] = useState("https://meet.skill365.edu/live-session");

  // Q&A state
  const [qaFilter, setQaFilter] = useState<"all" | "pending" | "answered">("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/trainer/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/signin");
        return;
      }
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as TrainerOverview;
        setData(json);
        if (json.courses[0] && !expandedCourseId) {
          setExpandedCourseId(json.courses[0].id);
          if (json.courses[0].modules[0]) {
            setTargetModuleId(json.courses[0].modules[0].id);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [router, expandedCourseId]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/signin");
      return;
    }
    loadData();
  }, [authLoading, user, router, loadData]);

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    setCreatingCourse(true);
    try {
      const priceCents = Math.round(Number(newCoursePrice || 0) * 100);
      const res = await fetch("/api/trainer/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newCourseTitle,
          subtitle: newCourseSubtitle,
          category: newCourseCategory,
          level: "Intermediate",
          priceCents,
        }),
      });
      if (res.ok) {
        setNewCourseTitle("");
        setNewCourseSubtitle("");
        showToast("Course created and published!");
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Unable to create course");
      }
    } finally {
      setCreatingCourse(false);
    }
  }

  async function handleAddModule(courseId: string) {
    if (!newModuleTitle.trim()) return;
    const res = await fetch("/api/trainer/modules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId, title: newModuleTitle.trim() }),
    });
    if (res.ok) {
      setNewModuleTitle("");
      showToast("Module added");
      await loadData();
    }
  }

  async function handleAddLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!targetModuleId || !lessonTitle.trim()) return;
    const res = await fetch("/api/trainer/lessons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        moduleId: targetModuleId,
        title: lessonTitle.trim(),
        duration: lessonDuration.trim() || "15:00",
        videoUrl: lessonVideoUrl.trim(),
        contentMd: lessonNotes.trim() || `### ${lessonTitle.trim()}\n\nDetailed trainer notes.`,
      }),
    });
    if (res.ok) {
      setLessonTitle("");
      setLessonVideoUrl("");
      setLessonNotes("");
      showToast("Lesson added to syllabus");
      await loadData();
    }
  }

  async function handleDeleteLesson(lessonId: string) {
    const res = await fetch(`/api/trainer/lessons/${lessonId}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Lesson removed");
      await loadData();
    }
  }

  async function handleCreateWebinar(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/trainer/webinars", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: webinarTitle,
        description: webinarDesc,
        dateLabel: webinarDateLabel,
        priceCents: Math.round(Number(webinarPrice || 0) * 100),
        meetingUrl: webinarUrl,
      }),
    });
    if (res.ok) {
      setWebinarTitle("");
      setWebinarDesc("");
      showToast("Live webinar scheduled");
      await loadData();
    }
  }

  async function handleUpdateWebinarStatus(id: string, status: WebinarStatus) {
    const res = await fetch(`/api/trainer/webinars/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Webinar status updated to ${status}`);
      await loadData();
    }
  }

  async function handleAnswerQuestion(questionId: string) {
    const draft = replyDrafts[questionId]?.trim();
    if (!draft) return;
    const res = await fetch(`/api/questions/${questionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer: draft }),
    });
    if (res.ok) {
      showToast("Answer published to student Q&A");
      await loadData();
    }
  }

  if (forbidden) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center flex flex-col items-center gap-4">
        <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-error-container text-on-error-container">
          <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
            block
          </span>
        </span>
        <h1 className="font-headline text-headline-md text-on-surface">
          Trainer Workspace Access Required
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Your current account is a Learner. Sign in with a Trainer or Admin account to manage courses, live webinars, and student Q&amp;A.
        </p>
        <div className="flex gap-3">
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-md"
          >
            Back to Learner Dashboard
          </Link>
          <Link
            href="/signin"
            className="px-5 py-2.5 rounded border border-outline-variant text-primary font-label text-label-md"
          >
            Switch Account
          </Link>
        </div>
      </div>
    );
  }

  if (authLoading || loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full animate-pulse">
        <div className="h-10 w-64 bg-surface-container rounded mb-6" />
        <div className="h-64 bg-surface-container rounded-lg" />
      </div>
    );
  }

  const pendingCount = data.questions.filter((q) => !q.answer).length;
  const filteredQuestions = data.questions.filter((q) => {
    if (qaFilter === "pending") return !q.answer;
    if (qaFilter === "answered") return Boolean(q.answer);
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-8 w-full">
      {/* Header + Summary Metrics */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-md">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              co_present
            </span>
            Trainer Portal
          </span>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
            Instructor Studio · {user?.name}
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant">
            Manage recorded course modules, schedule live webinars, and reply to student Q&amp;A.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg px-5 py-4 flex flex-col gap-1">
            <span className="font-headline text-headline-md text-primary tabular-nums">
              {data.courses.length}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">Courses</span>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg px-5 py-4 flex flex-col gap-1">
            <span className="font-headline text-headline-md text-primary tabular-nums">
              {data.webinars.length}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">Webinars</span>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg px-5 py-4 flex flex-col gap-1">
            <span className="font-headline text-headline-md text-tertiary tabular-nums">
              {pendingCount}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">Pending Q&amp;A</span>
          </div>
        </div>
      </section>

      {/* Portal Tabs */}
      <div
        role="tablist"
        className="self-start inline-flex flex-wrap items-center gap-2 p-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant"
      >
        {(
          [
            { id: "courses", label: "My Courses & Curriculum" },
            { id: "webinars", label: "Live Webinars" },
            { id: "qa", label: `Student Q&A (${pendingCount} pending)` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded font-label text-label-lg transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:text-primary hover:bg-surface-container-low"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Courses & Curriculum */}
      {activeTab === "courses" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 flex flex-col gap-6">
            {data.courses.map((course) => {
              const expanded = expandedCourseId === course.id;
              return (
                <div
                  key={course.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm"
                >
                  <div className="p-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-sm">
                          {course.category}
                        </span>
                        <span className="font-mono text-mono-md text-primary tabular-nums">
                          {formatPrice(course.priceCents)}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                          · {course._count.enrollments} learners
                        </span>
                      </div>
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        {course.title}
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {course.lessonCountLabel}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/learn/${course.slug}`}
                        className="px-3.5 py-2 rounded border border-outline-variant bg-surface-container-low text-primary font-label text-label-md hover:border-primary"
                      >
                        Preview Player
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setExpandedCourseId(expanded ? null : course.id);
                          if (!expanded && course.modules[0]) {
                            setTargetModuleId(course.modules[0].id);
                          }
                        }}
                        className="px-3.5 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-container cursor-pointer"
                      >
                        {expanded ? "Hide Syllabus" : "Edit Curriculum"}
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="p-6 border-t border-outline-variant bg-surface-container-low flex flex-col gap-5">
                      <div className="flex flex-col gap-3">
                        {course.modules.map((mod) => (
                          <div
                            key={mod.id}
                            className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden"
                          >
                            <div className="px-4 py-3 bg-surface-container font-title text-title-md text-on-surface flex items-center justify-between">
                              <span>{mod.title}</span>
                              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                                {mod.lessons.length} lessons
                              </span>
                            </div>
                            <ul className="divide-y divide-outline-variant">
                              {mod.lessons.map((lesson) => (
                                <li
                                  key={lesson.id}
                                  className="px-4 py-2.5 flex items-center justify-between gap-3 text-body-sm"
                                >
                                  <span className="text-on-surface truncate">{lesson.title}</span>
                                  <div className="flex items-center gap-3 shrink-0">
                                    <span className="font-mono text-on-surface-variant tabular-nums">
                                      {lesson.duration}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteLesson(lesson.id)}
                                      className="text-error hover:underline font-label text-label-sm cursor-pointer"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>

                      {/* Add Module */}
                      <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-outline-variant">
                        <input
                          type="text"
                          value={newModuleTitle}
                          onChange={(e) => setNewModuleTitle(e.target.value)}
                          placeholder="New module title (e.g., Module 5: Team Playbooks)"
                          className="flex-1 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddModule(course.id)}
                          className="px-4 py-2 rounded bg-surface-container-lowest border border-outline-variant text-primary hover:border-primary font-label text-label-md cursor-pointer"
                        >
                          + Add Module
                        </button>
                      </div>

                      {/* Add Lesson Form */}
                      <form
                        onSubmit={handleAddLesson}
                        className="p-4 rounded-md bg-surface-container-lowest border border-outline-variant flex flex-col gap-3"
                      >
                        <h3 className="font-title text-title-md text-on-surface">
                          Add New Lesson
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <select
                            value={targetModuleId}
                            onChange={(e) => setTargetModuleId(e.target.value)}
                            className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                          >
                            {course.modules.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.title}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            required
                            value={lessonTitle}
                            onChange={(e) => setLessonTitle(e.target.value)}
                            placeholder="Lesson title (e.g., 5.1 Team Audit)"
                            className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                          />
                          <input
                            type="text"
                            value={lessonDuration}
                            onChange={(e) => setLessonDuration(e.target.value)}
                            placeholder="18:00"
                            className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                          />
                        </div>
                        <input
                          type="url"
                          value={lessonVideoUrl}
                          onChange={(e) => setLessonVideoUrl(e.target.value)}
                          placeholder="Optional YouTube / Vimeo / MP4 URL"
                          className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                        />
                        <textarea
                          rows={2}
                          value={lessonNotes}
                          onChange={(e) => setLessonNotes(e.target.value)}
                          placeholder="Structured lesson markdown notes..."
                          className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                        />
                        <button
                          type="submit"
                          className="self-start px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer"
                        >
                          Publish Lesson
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Form: Launch New Course */}
          <aside className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Create New Course
            </h2>
            <form onSubmit={handleCreateCourse} className="flex flex-col gap-3">
              <input
                type="text"
                required
                value={newCourseTitle}
                onChange={(e) => setNewCourseTitle(e.target.value)}
                placeholder="Course title"
                className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md"
              />
              <textarea
                rows={3}
                required
                value={newCourseSubtitle}
                onChange={(e) => setNewCourseSubtitle(e.target.value)}
                placeholder="Clear 1-2 sentence outcome summary"
                className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newCourseCategory}
                  onChange={(e) => setNewCourseCategory(e.target.value)}
                  placeholder="Category"
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                />
                <input
                  type="number"
                  min={0}
                  required
                  value={newCoursePrice}
                  onChange={(e) => setNewCoursePrice(e.target.value)}
                  placeholder="Price USD"
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                />
              </div>
              <button
                type="submit"
                disabled={creatingCourse}
                className="w-full py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer"
              >
                {creatingCourse ? "Creating..." : "Launch Course"}
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* Tab 2: Live Webinars */}
      {activeTab === "webinars" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 flex flex-col gap-4">
            {data.webinars.map((w) => (
              <div
                key={w.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-mono-md text-primary">{w.dateLabel}</span>
                  <select
                    value={w.status}
                    onChange={(e) =>
                      handleUpdateWebinarStatus(w.id, e.target.value as WebinarStatus)
                    }
                    className="rounded border-outline-variant bg-surface-container-low text-on-surface font-label text-label-sm"
                  >
                    <option value="UPCOMING">UPCOMING</option>
                    <option value="LIVE">LIVE</option>
                    <option value="REPLAY">REPLAY</option>
                  </select>
                </div>
                <h2 className="font-headline text-headline-sm text-on-surface">{w.title}</h2>
                <p className="font-body text-body-sm text-on-surface-variant">{w.description}</p>
                <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-4">
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {w.seatsBooked} / {w.seatsTotal} seats booked · {formatPrice(w.priceCents)}
                  </span>
                  <Link
                    href={`/webinars/${w.slug}`}
                    className="font-label text-label-md text-primary hover:underline"
                  >
                    Open Waiting Room →
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Schedule Live Webinar
            </h2>
            <form onSubmit={handleCreateWebinar} className="flex flex-col gap-3">
              <input
                type="text"
                required
                value={webinarTitle}
                onChange={(e) => setWebinarTitle(e.target.value)}
                placeholder="Webinar title"
                className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md"
              />
              <textarea
                rows={3}
                required
                value={webinarDesc}
                onChange={(e) => setWebinarDesc(e.target.value)}
                placeholder="Session description & takeaways"
                className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md"
              />
              <input
                type="text"
                required
                value={webinarDateLabel}
                onChange={(e) => setWebinarDateLabel(e.target.value)}
                placeholder="Dec 28, 2026 · 1:00 PM EST"
                className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={0}
                  value={webinarPrice}
                  onChange={(e) => setWebinarPrice(e.target.value)}
                  placeholder="Price USD (0 = Free)"
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                />
                <input
                  type="url"
                  value={webinarUrl}
                  onChange={(e) => setWebinarUrl(e.target.value)}
                  placeholder="Meeting URL"
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer"
              >
                Publish Live Webinar
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* Tab 3: Student Q&A Inbox */}
      {activeTab === "qa" && (
        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "pending", "answered"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setQaFilter(f)}
                className={`px-3.5 py-1.5 rounded-full font-label text-label-md capitalize cursor-pointer ${
                  qaFilter === f
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            {filteredQuestions.map((q) => (
              <div
                key={q.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-label text-label-md text-primary">
                    {q.lesson
                      ? `${q.lesson.module.course.title} · ${q.lesson.title}`
                      : `Webinar · ${q.webinar?.title}`}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                      q.answer
                        ? "bg-surface-container-low text-primary border border-outline-variant"
                        : "bg-tertiary text-on-tertiary"
                    }`}
                  >
                    {q.answer ? "Answered" : "Needs Reply"}
                  </span>
                </div>

                <p className="font-title text-title-md text-on-surface">{q.body}</p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Asked by {q.author.name} ({q.author.email})
                </p>

                {q.answer ? (
                  <div className="p-4 rounded bg-surface-container-low border border-outline-variant">
                    <p className="font-label text-label-sm text-primary mb-1">
                      Published Answer ({q.responder?.name || "Trainer"})
                    </p>
                    <p className="font-body text-body-md text-on-surface">{q.answer}</p>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <input
                      type="text"
                      value={replyDrafts[q.id] || ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder="Write your trainer answer..."
                      className="flex-1 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md"
                    />
                    <button
                      type="button"
                      onClick={() => handleAnswerQuestion(q.id)}
                      className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer"
                    >
                      Send Answer
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
