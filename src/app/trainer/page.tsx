"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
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
  takeaways?: string | null;
  isFree: boolean;
}

interface TrainerModule {
  id: string;
  title: string;
  durationLabel: string;
  lessons: TrainerLesson[];
}

interface TrainerEnrollment {
  id: string;
  progressPercent: number;
  certificateCode: string | null;
  completedAt: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface TrainerCourse {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  level: string;
  priceCents: number;
  durationLabel: string;
  lessonCountLabel: string;
  imageUrl: string;
  published: boolean;
  modules: TrainerModule[];
  enrollments: TrainerEnrollment[];
  _count: { enrollments: number };
}

interface TrainerWebinarRegistration {
  id: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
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
  replayUrl: string | null;
  status: WebinarStatus;
  published: boolean;
  registrations: TrainerWebinarRegistration[];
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

interface PendingDelete {
  kind: "course" | "module" | "lesson" | "webinar";
  id: string;
  title: string;
  detail: string;
}

interface CourseEditDraft {
  title: string;
  subtitle: string;
  category: string;
  level: string;
  priceUsd: string;
  durationLabel: string;
  imageUrl: string;
  published: boolean;
}

interface LessonEditDraft {
  title: string;
  duration: string;
  videoUrl: string;
  contentMd: string;
  isFree: boolean;
}

interface WebinarEditDraft {
  title: string;
  description: string;
  dateLabel: string;
  priceUsd: string;
  seatsTotal: string;
  meetingUrl: string;
  replayUrl: string;
  status: WebinarStatus;
  published: boolean;
}

const COVER_ARTWORK_OPTIONS = [
  { value: "/images/course-ai-workflow.jpg", label: "AI Workflow" },
  { value: "/images/course-design-systems.jpg", label: "Design Systems" },
  { value: "/images/course-growth-sql.png", label: "Growth & SQL" },
  { value: "/images/hero-learning.jpg", label: "Learning Studio" },
] as const;

const LEVEL_OPTIONS = ["All Levels", "Beginner", "Intermediate", "Practical", "Advanced"];

const DEFAULT_COURSE_COVER = "/images/course-ai-workflow.jpg";
const DEFAULT_WEBINAR_DATE = "Dec 28, 2026 · 1:00 PM EST";
const DEFAULT_WEBINAR_URL = "https://meet.skill365.edu/live-session";

function pluralize(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : plural ?? `${singular}s`}`;
}

function normalizeLessonCountLabel(label: string): string {
  return label.replace(/\b1 lessons\b/i, "1 lesson");
}

function CoverArtworkPicker({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (nextUrl: string) => void;
}) {
  const hasOption = COVER_ARTWORK_OPTIONS.some((opt) => opt.value === value);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-label text-label-md text-on-surface">
        Cover Artwork
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
      >
        {COVER_ARTWORK_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label} ({opt.value})
          </option>
        ))}
        {!hasOption && value && <option value={value}>{value}</option>}
      </select>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {COVER_ARTWORK_OPTIONS.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={selected}
              className={`group rounded-md overflow-hidden border text-left transition-colors cursor-pointer ${
                selected
                  ? "border-primary ring-2 ring-primary/30 bg-surface-container-low"
                  : "border-outline-variant hover:border-primary/60 bg-surface-container-lowest"
              }`}
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-surface-container">
                <img
                  src={opt.value}
                  alt={opt.label}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="px-2 py-1 flex items-center justify-between gap-1">
                <span className="font-label text-label-sm text-on-surface truncate">
                  {opt.label}
                </span>
                {selected && (
                  <span
                    className="material-symbols-outlined text-[14px] text-primary shrink-0"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function TrainerPortalPage() {
  const router = useRouter();
  const { user, authLoading, showToast } = useApp();
  const [data, setData] = useState<TrainerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [activeTab, setActiveTab] = useState<"courses" | "webinars" | "qa">("courses");
  const initializedExpandedRef = useRef(false);

  // Course creation state
  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [newCourseSubtitle, setNewCourseSubtitle] = useState("");
  const [newCourseCategory, setNewCourseCategory] = useState("AI & Automation");
  const [newCoursePrice, setNewCoursePrice] = useState("79");
  const [newCourseImageUrl, setNewCourseImageUrl] = useState(DEFAULT_COURSE_COVER);
  const [creatingCourse, setCreatingCourse] = useState(false);

  // Course expansion, edit & roster state
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(null);
  const [openRosterCourseIds, setOpenRosterCourseIds] = useState<Record<string, boolean>>({});
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseDraft, setCourseDraft] = useState<CourseEditDraft | null>(null);
  const [savingCourseId, setSavingCourseId] = useState<string | null>(null);

  // Module & Lesson editor state
  const [newModuleTitles, setNewModuleTitles] = useState<Record<string, string>>({});
  const [addingModuleCourseId, setAddingModuleCourseId] = useState<string | null>(null);
  const [renamingModuleId, setRenamingModuleId] = useState<string | null>(null);
  const [moduleTitleDraft, setModuleTitleDraft] = useState("");
  const [savingModuleId, setSavingModuleId] = useState<string | null>(null);

  const [targetModuleId, setTargetModuleId] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonDuration, setLessonDuration] = useState("18:00");
  const [lessonVideoUrl, setLessonVideoUrl] = useState("");
  const [lessonNotes, setLessonNotes] = useState("");
  const [lessonIsFree, setLessonIsFree] = useState(false);
  const [addingLesson, setAddingLesson] = useState(false);

  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonDraft, setLessonDraft] = useState<LessonEditDraft | null>(null);
  const [savingLessonId, setSavingLessonId] = useState<string | null>(null);

  // Webinar creation, edit & registrants state
  const [webinarTitle, setWebinarTitle] = useState("");
  const [webinarDesc, setWebinarDesc] = useState("");
  const [webinarDateLabel, setWebinarDateLabel] = useState(DEFAULT_WEBINAR_DATE);
  const [webinarPrice, setWebinarPrice] = useState("0");
  const [webinarSeats, setWebinarSeats] = useState("60");
  const [webinarUrl, setWebinarUrl] = useState(DEFAULT_WEBINAR_URL);
  const [creatingWebinar, setCreatingWebinar] = useState(false);

  const [openRegistrantsIds, setOpenRegistrantsIds] = useState<Record<string, boolean>>({});
  const [editingWebinarId, setEditingWebinarId] = useState<string | null>(null);
  const [webinarDraft, setWebinarDraft] = useState<WebinarEditDraft | null>(null);
  const [savingWebinarId, setSavingWebinarId] = useState<string | null>(null);

  // Q&A state
  const [qaFilter, setQaFilter] = useState<"all" | "pending" | "answered">("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);
  const [editAnswerDraft, setEditAnswerDraft] = useState("");
  const [savingAnswerId, setSavingAnswerId] = useState<string | null>(null);

  // Reusable Delete Confirmation Modal state
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [deleting, setDeleting] = useState(false);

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
        if (!initializedExpandedRef.current && json.courses[0]) {
          initializedExpandedRef.current = true;
          setExpandedCourseId(json.courses[0].id);
          if (json.courses[0].modules[0]) {
            setTargetModuleId(json.courses[0].modules[0].id);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/signin");
      return;
    }
    loadData();
  }, [authLoading, user, router, loadData]);

  useEffect(() => {
    if (!pendingDelete) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleting) {
        setPendingDelete(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingDelete, deleting]);

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    setCreatingCourse(true);
    try {
      const priceCents = Math.max(0, Math.round(Number(newCoursePrice || 0) * 100));
      const res = await fetch("/api/trainer/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newCourseTitle,
          subtitle: newCourseSubtitle,
          category: newCourseCategory,
          level: "Intermediate",
          priceCents,
          imageUrl: newCourseImageUrl,
        }),
      });
      if (res.ok) {
        const created = (await res.json()) as { course?: { id: string; modules?: Array<{ id: string }> } };
        setNewCourseTitle("");
        setNewCourseSubtitle("");
        setNewCourseCategory("AI & Automation");
        setNewCoursePrice("79");
        setNewCourseImageUrl(DEFAULT_COURSE_COVER);
        if (created.course?.id) {
          setExpandedCourseId(created.course.id);
          if (created.course.modules?.[0]?.id) {
            setTargetModuleId(created.course.modules[0].id);
          }
        }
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

  function startEditingCourse(course: TrainerCourse) {
    if (editingCourseId === course.id) {
      setEditingCourseId(null);
      setCourseDraft(null);
      return;
    }
    setEditingCourseId(course.id);
    setCourseDraft({
      title: course.title,
      subtitle: course.subtitle,
      category: course.category,
      level: course.level,
      priceUsd: String(course.priceCents / 100),
      durationLabel: course.durationLabel,
      imageUrl: course.imageUrl || DEFAULT_COURSE_COVER,
      published: course.published,
    });
  }

  async function handleSaveCourse(e: React.FormEvent, courseId: string) {
    e.preventDefault();
    if (!courseDraft) return;
    setSavingCourseId(courseId);
    try {
      const priceCents = Math.max(0, Math.round(Number(courseDraft.priceUsd || 0) * 100));
      const res = await fetch(`/api/trainer/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: courseDraft.title,
          subtitle: courseDraft.subtitle,
          category: courseDraft.category,
          level: courseDraft.level,
          priceCents,
          durationLabel: courseDraft.durationLabel,
          imageUrl: courseDraft.imageUrl,
          published: courseDraft.published,
        }),
      });
      if (res.ok) {
        setEditingCourseId(null);
        setCourseDraft(null);
        showToast("Course updated");
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Unable to update course");
      }
    } finally {
      setSavingCourseId(null);
    }
  }

  async function handleAddModule(courseId: string) {
    const title = (newModuleTitles[courseId] || "").trim();
    if (!title) {
      showToast("Enter a module title first");
      return;
    }
    setAddingModuleCourseId(courseId);
    try {
      const res = await fetch("/api/trainer/modules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId, title }),
      });
      if (res.ok) {
        const created = (await res.json()) as { module?: { id: string } };
        setNewModuleTitles((prev) => ({ ...prev, [courseId]: "" }));
        if (created.module?.id) {
          setTargetModuleId(created.module.id);
        }
        showToast("Module added");
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Unable to add module");
      }
    } finally {
      setAddingModuleCourseId(null);
    }
  }

  async function handleSaveModuleRename(e: React.FormEvent, moduleId: string) {
    e.preventDefault();
    const trimmed = moduleTitleDraft.trim();
    if (!trimmed) {
      showToast("Module title cannot be empty");
      return;
    }
    setSavingModuleId(moduleId);
    try {
      const res = await fetch(`/api/trainer/modules/${moduleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      if (res.ok) {
        setRenamingModuleId(null);
        setModuleTitleDraft("");
        showToast("Module renamed");
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Unable to rename module");
      }
    } finally {
      setSavingModuleId(null);
    }
  }

  async function handleAddLesson(e: React.FormEvent, course: TrainerCourse) {
    e.preventDefault();
    const effectiveModuleId = course.modules.some((m) => m.id === targetModuleId)
      ? targetModuleId
      : course.modules[0]?.id || "";
    if (!effectiveModuleId || !lessonTitle.trim()) return;
    setAddingLesson(true);
    try {
      const res = await fetch("/api/trainer/lessons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moduleId: effectiveModuleId,
          title: lessonTitle.trim(),
          duration: lessonDuration.trim() || "15:00",
          videoUrl: lessonVideoUrl.trim(),
          contentMd: lessonNotes.trim() || `### ${lessonTitle.trim()}\n\nDetailed trainer notes.`,
          isFree: lessonIsFree,
        }),
      });
      if (res.ok) {
        setLessonTitle("");
        setLessonDuration("18:00");
        setLessonVideoUrl("");
        setLessonNotes("");
        setLessonIsFree(false);
        showToast("Lesson added to syllabus");
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Unable to add lesson");
      }
    } finally {
      setAddingLesson(false);
    }
  }

  function startEditingLesson(lesson: TrainerLesson) {
    if (editingLessonId === lesson.id) {
      setEditingLessonId(null);
      setLessonDraft(null);
      return;
    }
    setEditingLessonId(lesson.id);
    setLessonDraft({
      title: lesson.title,
      duration: lesson.duration,
      videoUrl: lesson.videoUrl || "",
      contentMd: lesson.contentMd,
      isFree: lesson.isFree,
    });
  }

  async function handleSaveLesson(e: React.FormEvent, lessonId: string) {
    e.preventDefault();
    if (!lessonDraft) return;
    setSavingLessonId(lessonId);
    try {
      const res = await fetch(`/api/trainer/lessons/${lessonId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: lessonDraft.title,
          duration: lessonDraft.duration,
          videoUrl: lessonDraft.videoUrl,
          contentMd: lessonDraft.contentMd,
          isFree: lessonDraft.isFree,
        }),
      });
      if (res.ok) {
        setEditingLessonId(null);
        setLessonDraft(null);
        showToast("Lesson updated");
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Unable to update lesson");
      }
    } finally {
      setSavingLessonId(null);
    }
  }

  async function handleCreateWebinar(e: React.FormEvent) {
    e.preventDefault();
    setCreatingWebinar(true);
    try {
      const res = await fetch("/api/trainer/webinars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: webinarTitle,
          description: webinarDesc,
          dateLabel: webinarDateLabel,
          priceCents: Math.max(0, Math.round(Number(webinarPrice || 0) * 100)),
          seatsTotal: Math.max(1, Math.round(Number(webinarSeats || 60))),
          meetingUrl: webinarUrl,
        }),
      });
      if (res.ok) {
        setWebinarTitle("");
        setWebinarDesc("");
        setWebinarDateLabel(DEFAULT_WEBINAR_DATE);
        setWebinarPrice("0");
        setWebinarSeats("60");
        setWebinarUrl(DEFAULT_WEBINAR_URL);
        showToast("Live webinar scheduled");
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Unable to schedule webinar");
      }
    } finally {
      setCreatingWebinar(false);
    }
  }

  function startEditingWebinar(w: TrainerWebinar) {
    if (editingWebinarId === w.id) {
      setEditingWebinarId(null);
      setWebinarDraft(null);
      return;
    }
    setEditingWebinarId(w.id);
    setWebinarDraft({
      title: w.title,
      description: w.description,
      dateLabel: w.dateLabel,
      priceUsd: String(w.priceCents / 100),
      seatsTotal: String(w.seatsTotal),
      meetingUrl: w.meetingUrl,
      replayUrl: w.replayUrl || "",
      status: w.status,
      published: w.published,
    });
  }

  async function handleSaveWebinar(e: React.FormEvent, webinarId: string) {
    e.preventDefault();
    if (!webinarDraft) return;
    setSavingWebinarId(webinarId);
    try {
      const res = await fetch(`/api/trainer/webinars/${webinarId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: webinarDraft.title,
          description: webinarDraft.description,
          dateLabel: webinarDraft.dateLabel,
          priceCents: Math.max(0, Math.round(Number(webinarDraft.priceUsd || 0) * 100)),
          seatsTotal: Math.max(1, Math.round(Number(webinarDraft.seatsTotal || 1))),
          meetingUrl: webinarDraft.meetingUrl,
          replayUrl: webinarDraft.replayUrl,
          status: webinarDraft.status,
          published: webinarDraft.published,
        }),
      });
      if (res.ok) {
        setEditingWebinarId(null);
        setWebinarDraft(null);
        showToast("Webinar updated");
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Unable to update webinar");
      }
    } finally {
      setSavingWebinarId(null);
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
    } else {
      const err = (await res.json()) as { error?: string };
      showToast(err.error || "Unable to update webinar status");
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const endpointMap: Record<PendingDelete["kind"], string> = {
        course: `/api/trainer/courses/${pendingDelete.id}`,
        module: `/api/trainer/modules/${pendingDelete.id}`,
        lesson: `/api/trainer/lessons/${pendingDelete.id}`,
        webinar: `/api/trainer/webinars/${pendingDelete.id}`,
      };
      const successMap: Record<PendingDelete["kind"], string> = {
        course: "Course deleted",
        module: "Module deleted",
        lesson: "Lesson removed",
        webinar: "Webinar deleted",
      };

      const res = await fetch(endpointMap[pendingDelete.kind], { method: "DELETE" });
      if (res.ok) {
        if (pendingDelete.kind === "course" && expandedCourseId === pendingDelete.id) {
          setExpandedCourseId(null);
        }
        if (pendingDelete.kind === "module" && targetModuleId === pendingDelete.id) {
          setTargetModuleId("");
        }
        if (pendingDelete.kind === "lesson" && editingLessonId === pendingDelete.id) {
          setEditingLessonId(null);
          setLessonDraft(null);
        }
        if (pendingDelete.kind === "webinar" && editingWebinarId === pendingDelete.id) {
          setEditingWebinarId(null);
          setWebinarDraft(null);
        }
        showToast(successMap[pendingDelete.kind]);
        setPendingDelete(null);
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Unable to delete item");
      }
    } finally {
      setDeleting(false);
    }
  }

  async function handleAnswerQuestion(questionId: string) {
    const draft = replyDrafts[questionId]?.trim();
    if (!draft) {
      showToast("Write an answer before publishing");
      return;
    }
    setSavingAnswerId(questionId);
    try {
      const res = await fetch(`/api/questions/${questionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: draft }),
      });
      if (res.ok) {
        setReplyDrafts((prev) => ({ ...prev, [questionId]: "" }));
        showToast("Answer published to student Q&A");
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Unable to publish answer");
      }
    } finally {
      setSavingAnswerId(null);
    }
  }

  async function handleSaveEditedAnswer(questionId: string) {
    const draft = editAnswerDraft.trim();
    if (!draft) {
      showToast("Answer cannot be empty");
      return;
    }
    setSavingAnswerId(questionId);
    try {
      const res = await fetch(`/api/questions/${questionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: draft }),
      });
      if (res.ok) {
        setEditingAnswerId(null);
        setEditAnswerDraft("");
        showToast("Answer updated");
        await loadData();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Unable to update answer");
      }
    } finally {
      setSavingAnswerId(null);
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
          <Link
            href="/trainer/launch"
            className="self-start mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              rocket_launch
            </span>
            Course launch editor
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg px-5 py-4 flex flex-col gap-1">
            <span className="font-headline text-headline-md text-primary tabular-nums">
              {data.courses.length}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {data.courses.length === 1 ? "Course" : "Courses"}
            </span>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg px-5 py-4 flex flex-col gap-1">
            <span className="font-headline text-headline-md text-primary tabular-nums">
              {data.webinars.length}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              {data.webinars.length === 1 ? "Webinar" : "Webinars"}
            </span>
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
            {data.courses.length === 0 ? (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-8 text-center flex flex-col items-center gap-2">
                <p className="font-title text-title-md text-on-surface">No courses yet</p>
                <p className="font-body text-body-md text-on-surface-variant">
                  Use the Create New Course form to publish your first curriculum.
                </p>
              </div>
            ) : (
              data.courses.map((course) => {
                const expanded = expandedCourseId === course.id;
                const rosterOpen = Boolean(openRosterCourseIds[course.id]);
                const editingCourse = editingCourseId === course.id && courseDraft !== null;
                const effectiveModuleId = course.modules.some((m) => m.id === targetModuleId)
                  ? targetModuleId
                  : course.modules[0]?.id || "";
                const learnerCount = course.enrollments?.length ?? course._count.enrollments;

                return (
                  <div
                    key={course.id}
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm"
                  >
                    <div className="p-6 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-sm">
                            {course.category}
                          </span>
                          {!course.published && (
                            <span className="px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-label-sm">
                              Draft
                            </span>
                          )}
                          <span className="font-mono text-mono-md text-primary tabular-nums">
                            {formatPrice(course.priceCents)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenRosterCourseIds((prev) => ({
                                ...prev,
                                [course.id]: !prev[course.id],
                              }))
                            }
                            aria-expanded={rosterOpen}
                            className="font-body text-body-sm text-primary hover:underline tabular-nums cursor-pointer"
                          >
                            · {pluralize(learnerCount, "learner")}
                          </button>
                        </div>
                        <h2 className="font-headline text-headline-sm text-on-surface">
                          {course.title}
                        </h2>
                        <p className="font-body text-body-sm text-on-surface-variant">
                          {normalizeLessonCountLabel(course.lessonCountLabel)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenRosterCourseIds((prev) => ({
                              ...prev,
                              [course.id]: !prev[course.id],
                            }))
                          }
                          aria-expanded={rosterOpen}
                          className={`px-3.5 py-2 rounded border font-label text-label-md cursor-pointer ${
                            rosterOpen
                              ? "border-primary bg-surface-container text-primary"
                              : "border-outline-variant bg-surface-container-low text-on-surface hover:border-primary hover:text-primary"
                          }`}
                        >
                          Roster ({learnerCount})
                        </button>
                        <Link
                          href={`/learn/${course.slug}`}
                          className="px-3.5 py-2 rounded border border-outline-variant bg-surface-container-low text-primary font-label text-label-md hover:border-primary"
                        >
                          Preview Player
                        </Link>
                        <Link
                          href={`/trainer/launch/${course.id}`}
                          className="px-3.5 py-2 rounded border border-primary bg-surface-container-low text-primary font-label text-label-md hover:bg-surface-container"
                        >
                          Launch Editor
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

                    {/* Student Roster Table */}
                    {rosterOpen && (
                      <div className="px-6 py-4 border-t border-outline-variant bg-surface-container-low flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-title text-title-md text-on-surface">
                            Student Roster ({pluralize(learnerCount, "learner")})
                          </h3>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenRosterCourseIds((prev) => ({
                                ...prev,
                                [course.id]: false,
                              }))
                            }
                            className="font-label text-label-sm text-on-surface-variant hover:text-primary cursor-pointer"
                          >
                            Close Roster
                          </button>
                        </div>
                        {course.enrollments.length === 0 ? (
                          <p className="font-body text-body-sm text-on-surface-variant py-2">
                            No learners enrolled in this course yet.
                          </p>
                        ) : (
                          <div className="overflow-x-auto rounded-md border border-outline-variant bg-surface-container-lowest">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-outline-variant bg-surface-container">
                                  <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                                    Learner
                                  </th>
                                  <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                                    Email
                                  </th>
                                  <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                                    Progress
                                  </th>
                                  <th className="px-4 py-2.5 font-label text-label-sm text-on-surface-variant">
                                    Certificate
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-outline-variant">
                                {course.enrollments.map((enr) => (
                                  <tr key={enr.id} className="text-body-sm">
                                    <td className="px-4 py-2.5 font-title text-on-surface">
                                      {enr.user.name}
                                    </td>
                                    <td className="px-4 py-2.5 font-body text-on-surface-variant">
                                      {enr.user.email}
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <div className="flex items-center gap-2">
                                        <div className="w-20 h-1.5 rounded-full bg-surface-container overflow-hidden">
                                          <div
                                            className="h-full bg-primary rounded-full"
                                            style={{ width: `${enr.progressPercent}%` }}
                                          />
                                        </div>
                                        <span className="font-mono text-mono-md text-on-surface tabular-nums">
                                          {enr.progressPercent}%
                                        </span>
                                      </div>
                                    </td>
                                    <td className="px-4 py-2.5">
                                      {enr.certificateCode ? (
                                        <Link
                                          href={`/certificates/${enr.certificateCode}`}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant font-mono text-label-sm text-primary hover:underline"
                                        >
                                          Issued · {enr.certificateCode}
                                        </Link>
                                      ) : (
                                        <span className="font-body text-body-sm text-on-surface-variant">
                                          In progress
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Expanded Curriculum + Course Edit */}
                    {expanded && (
                      <div className="p-6 border-t border-outline-variant bg-surface-container-low flex flex-col gap-5">
                        {/* Course Metadata Bar & Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-md bg-surface-container-lowest border border-outline-variant">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={course.imageUrl || DEFAULT_COURSE_COVER}
                              alt={course.title}
                              className="w-16 h-10 rounded object-cover border border-outline-variant shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-body text-body-sm text-on-surface truncate">
                                {course.level} · {course.durationLabel} ·{" "}
                                <span className={course.published ? "text-primary" : "text-error"}>
                                  {course.published ? "Published" : "Draft"}
                                </span>
                              </p>
                              <p className="font-body text-body-sm text-on-surface-variant truncate">
                                {course.subtitle}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditingCourse(course)}
                              className="px-3.5 py-1.5 rounded border border-outline-variant bg-surface-container-low text-primary hover:border-primary font-label text-label-md cursor-pointer"
                            >
                              {editingCourse ? "Close Editor" : "Edit Course"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingDelete({
                                  kind: "course",
                                  id: course.id,
                                  title: course.title,
                                  detail:
                                    "All modules, lessons, and learner enrollments for this course will be removed.",
                                })
                              }
                              className="px-3.5 py-1.5 rounded border border-outline-variant text-error hover:bg-error-container hover:text-on-error-container font-label text-label-md cursor-pointer"
                            >
                              Delete Course
                            </button>
                          </div>
                        </div>

                        {/* Inline Edit Course Form */}
                        {editingCourse && courseDraft && (
                          <form
                            onSubmit={(e) => handleSaveCourse(e, course.id)}
                            className="p-4 rounded-md bg-surface-container-lowest border border-primary/40 flex flex-col gap-4"
                          >
                            <h3 className="font-title text-title-md text-on-surface">
                              Edit Course Details
                            </h3>

                            <div className="flex flex-col gap-1.5">
                              <label
                                htmlFor={`edit-course-title-${course.id}`}
                                className="font-label text-label-md text-on-surface"
                              >
                                Course Title
                              </label>
                              <input
                                id={`edit-course-title-${course.id}`}
                                type="text"
                                required
                                value={courseDraft.title}
                                onChange={(e) =>
                                  setCourseDraft({ ...courseDraft, title: e.target.value })
                                }
                                className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                              />
                            </div>

                            <div className="flex flex-col gap-1.5">
                              <label
                                htmlFor={`edit-course-summary-${course.id}`}
                                className="font-label text-label-md text-on-surface"
                              >
                                Course Summary
                              </label>
                              <textarea
                                id={`edit-course-summary-${course.id}`}
                                rows={2}
                                required
                                value={courseDraft.subtitle}
                                onChange={(e) =>
                                  setCourseDraft({ ...courseDraft, subtitle: e.target.value })
                                }
                                className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                              />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                              <div className="flex flex-col gap-1.5">
                                <label
                                  htmlFor={`edit-course-category-${course.id}`}
                                  className="font-label text-label-md text-on-surface"
                                >
                                  Category
                                </label>
                                <input
                                  id={`edit-course-category-${course.id}`}
                                  type="text"
                                  required
                                  value={courseDraft.category}
                                  onChange={(e) =>
                                    setCourseDraft({ ...courseDraft, category: e.target.value })
                                  }
                                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <label
                                  htmlFor={`edit-course-level-${course.id}`}
                                  className="font-label text-label-md text-on-surface"
                                >
                                  Level
                                </label>
                                <select
                                  id={`edit-course-level-${course.id}`}
                                  value={courseDraft.level}
                                  onChange={(e) =>
                                    setCourseDraft({ ...courseDraft, level: e.target.value })
                                  }
                                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                                >
                                  {LEVEL_OPTIONS.map((lvl) => (
                                    <option key={lvl} value={lvl}>
                                      {lvl}
                                    </option>
                                  ))}
                                  {!LEVEL_OPTIONS.includes(courseDraft.level) && (
                                    <option value={courseDraft.level}>{courseDraft.level}</option>
                                  )}
                                </select>
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <label
                                  htmlFor={`edit-course-price-${course.id}`}
                                  className="font-label text-label-md text-on-surface"
                                >
                                  Price (₹)
                                </label>
                                <input
                                  id={`edit-course-price-${course.id}`}
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  required
                                  value={courseDraft.priceUsd}
                                  onChange={(e) =>
                                    setCourseDraft({ ...courseDraft, priceUsd: e.target.value })
                                  }
                                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm focus:border-primary focus:ring-primary"
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <label
                                  htmlFor={`edit-course-duration-${course.id}`}
                                  className="font-label text-label-md text-on-surface"
                                >
                                  Duration
                                </label>
                                <input
                                  id={`edit-course-duration-${course.id}`}
                                  type="text"
                                  required
                                  value={courseDraft.durationLabel}
                                  onChange={(e) =>
                                    setCourseDraft({
                                      ...courseDraft,
                                      durationLabel: e.target.value,
                                    })
                                  }
                                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm focus:border-primary focus:ring-primary"
                                />
                              </div>
                            </div>

                            <CoverArtworkPicker
                              id={`edit-course-cover-${course.id}`}
                              value={courseDraft.imageUrl}
                              onChange={(nextUrl) =>
                                setCourseDraft({ ...courseDraft, imageUrl: nextUrl })
                              }
                            />

                            <label className="inline-flex items-center gap-2.5 self-start cursor-pointer">
                              <input
                                type="checkbox"
                                checked={courseDraft.published}
                                onChange={(e) =>
                                  setCourseDraft({ ...courseDraft, published: e.target.checked })
                                }
                                className="rounded border-outline-variant text-primary focus:ring-primary"
                              />
                              <span className="font-label text-label-md text-on-surface">
                                Published (visible in public catalog)
                              </span>
                            </label>

                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="submit"
                                disabled={savingCourseId === course.id}
                                className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer disabled:opacity-60"
                              >
                                {savingCourseId === course.id ? "Saving..." : "Save Course"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCourseId(null);
                                  setCourseDraft(null);
                                }}
                                className="px-4 py-2 rounded border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        )}

                        {/* Modules & Lessons */}
                        <div className="flex flex-col gap-3">
                          {course.modules.map((mod) => {
                            const isRenamingMod = renamingModuleId === mod.id;
                            return (
                              <div
                                key={mod.id}
                                className="bg-surface-container-lowest border border-outline-variant rounded-md overflow-hidden"
                              >
                                <div className="px-4 py-3 bg-surface-container font-title text-title-md text-on-surface flex flex-wrap items-center justify-between gap-2">
                                  {isRenamingMod ? (
                                    <form
                                      onSubmit={(e) => handleSaveModuleRename(e, mod.id)}
                                      className="flex flex-wrap items-center gap-2 flex-1"
                                    >
                                      <input
                                        type="text"
                                        required
                                        aria-label="Module title"
                                        value={moduleTitleDraft}
                                        onChange={(e) => setModuleTitleDraft(e.target.value)}
                                        className="flex-1 min-w-[200px] rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                                      />
                                      <button
                                        type="submit"
                                        disabled={savingModuleId === mod.id}
                                        className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm cursor-pointer disabled:opacity-60"
                                      >
                                        {savingModuleId === mod.id ? "Saving..." : "Save"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setRenamingModuleId(null);
                                          setModuleTitleDraft("");
                                        }}
                                        className="px-3 py-1.5 rounded border border-outline-variant text-on-surface-variant font-label text-label-sm cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </form>
                                  ) : (
                                    <>
                                      <span>{mod.title}</span>
                                      <div className="flex items-center gap-3">
                                        <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                                          {pluralize(mod.lessons.length, "lesson")}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setRenamingModuleId(mod.id);
                                            setModuleTitleDraft(mod.title);
                                          }}
                                          className="text-primary hover:underline font-label text-label-sm cursor-pointer"
                                        >
                                          Rename
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPendingDelete({
                                              kind: "module",
                                              id: mod.id,
                                              title: mod.title,
                                              detail: `This will remove ${pluralize(
                                                mod.lessons.length,
                                                "lesson"
                                              )} inside this module.`,
                                            })
                                          }
                                          className="text-error hover:underline font-label text-label-sm cursor-pointer"
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    </>
                                  )}
                                </div>

                                {mod.lessons.length === 0 ? (
                                  <p className="px-4 py-3 font-body text-body-sm text-on-surface-variant">
                                    No lessons in this module yet.
                                  </p>
                                ) : (
                                  <ul className="divide-y divide-outline-variant">
                                    {mod.lessons.map((lesson) => {
                                      const isEditingThisLesson =
                                        editingLessonId === lesson.id && lessonDraft !== null;
                                      return (
                                        <li key={lesson.id} className="px-4 py-2.5 flex flex-col gap-3">
                                          <div className="flex items-center justify-between gap-3 text-body-sm">
                                            <div className="flex items-center gap-2 min-w-0">
                                              <span className="text-on-surface truncate">
                                                {lesson.title}
                                              </span>
                                              {lesson.isFree && (
                                                <span className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-sm text-primary shrink-0">
                                                  Free Preview
                                                </span>
                                              )}
                                            </div>
                                            <div className="flex items-center gap-3 shrink-0">
                                              <span className="font-mono text-on-surface-variant tabular-nums">
                                                {lesson.duration}
                                              </span>
                                              <button
                                                type="button"
                                                onClick={() => startEditingLesson(lesson)}
                                                className="text-primary hover:underline font-label text-label-sm cursor-pointer"
                                              >
                                                {isEditingThisLesson ? "Close" : "Edit"}
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setPendingDelete({
                                                    kind: "lesson",
                                                    id: lesson.id,
                                                    title: lesson.title,
                                                    detail:
                                                      "This lesson and its Q&A notes will be removed from the syllabus.",
                                                  })
                                                }
                                                className="text-error hover:underline font-label text-label-sm cursor-pointer"
                                              >
                                                Delete
                                              </button>
                                            </div>
                                          </div>

                                          {isEditingThisLesson && lessonDraft && (
                                            <form
                                              onSubmit={(e) => handleSaveLesson(e, lesson.id)}
                                              className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-3"
                                            >
                                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                <div className="sm:col-span-2 flex flex-col gap-1">
                                                  <label
                                                    htmlFor={`edit-lesson-title-${lesson.id}`}
                                                    className="font-label text-label-sm text-on-surface"
                                                  >
                                                    Lesson Title
                                                  </label>
                                                  <input
                                                    id={`edit-lesson-title-${lesson.id}`}
                                                    type="text"
                                                    required
                                                    value={lessonDraft.title}
                                                    onChange={(e) =>
                                                      setLessonDraft({
                                                        ...lessonDraft,
                                                        title: e.target.value,
                                                      })
                                                    }
                                                    className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                                                  />
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                  <label
                                                    htmlFor={`edit-lesson-duration-${lesson.id}`}
                                                    className="font-label text-label-sm text-on-surface"
                                                  >
                                                    Duration
                                                  </label>
                                                  <input
                                                    id={`edit-lesson-duration-${lesson.id}`}
                                                    type="text"
                                                    value={lessonDraft.duration}
                                                    onChange={(e) =>
                                                      setLessonDraft({
                                                        ...lessonDraft,
                                                        duration: e.target.value,
                                                      })
                                                    }
                                                    className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm focus:border-primary focus:ring-primary"
                                                  />
                                                </div>
                                              </div>

                                              <div className="flex flex-col gap-1">
                                                <label
                                                  htmlFor={`edit-lesson-video-${lesson.id}`}
                                                  className="font-label text-label-sm text-on-surface"
                                                >
                                                  Video URL
                                                </label>
                                                <input
                                                  id={`edit-lesson-video-${lesson.id}`}
                                                  type="url"
                                                  value={lessonDraft.videoUrl}
                                                  onChange={(e) =>
                                                    setLessonDraft({
                                                      ...lessonDraft,
                                                      videoUrl: e.target.value,
                                                    })
                                                  }
                                                  placeholder="Optional YouTube / Vimeo / MP4 URL"
                                                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                                                />
                                              </div>

                                              <div className="flex flex-col gap-1">
                                                <label
                                                  htmlFor={`edit-lesson-notes-${lesson.id}`}
                                                  className="font-label text-label-sm text-on-surface"
                                                >
                                                  Lesson Notes (Markdown)
                                                </label>
                                                <textarea
                                                  id={`edit-lesson-notes-${lesson.id}`}
                                                  rows={4}
                                                  value={lessonDraft.contentMd}
                                                  onChange={(e) =>
                                                    setLessonDraft({
                                                      ...lessonDraft,
                                                      contentMd: e.target.value,
                                                    })
                                                  }
                                                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                                                />
                                              </div>

                                              <label className="inline-flex items-center gap-2 self-start cursor-pointer">
                                                <input
                                                  type="checkbox"
                                                  checked={lessonDraft.isFree}
                                                  onChange={(e) =>
                                                    setLessonDraft({
                                                      ...lessonDraft,
                                                      isFree: e.target.checked,
                                                    })
                                                  }
                                                  className="rounded border-outline-variant text-primary focus:ring-primary"
                                                />
                                                <span className="font-label text-label-sm text-on-surface">
                                                  Free preview lesson
                                                </span>
                                              </label>

                                              <div className="flex items-center gap-2">
                                                <button
                                                  type="submit"
                                                  disabled={savingLessonId === lesson.id}
                                                  className="px-3.5 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-sm cursor-pointer disabled:opacity-60"
                                                >
                                                  {savingLessonId === lesson.id
                                                    ? "Saving..."
                                                    : "Save Lesson"}
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setEditingLessonId(null);
                                                    setLessonDraft(null);
                                                  }}
                                                  className="px-3.5 py-1.5 rounded border border-outline-variant text-on-surface-variant font-label text-label-sm cursor-pointer"
                                                >
                                                  Cancel
                                                </button>
                                              </div>
                                            </form>
                                          )}
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Add Module */}
                        <div className="flex flex-col gap-1.5 pt-2 border-t border-outline-variant">
                          <label
                            htmlFor={`new-module-title-${course.id}`}
                            className="font-label text-label-sm text-on-surface"
                          >
                            New Module Title
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              id={`new-module-title-${course.id}`}
                              type="text"
                              value={newModuleTitles[course.id] || ""}
                              onChange={(e) =>
                                setNewModuleTitles((prev) => ({
                                  ...prev,
                                  [course.id]: e.target.value,
                                }))
                              }
                              placeholder="New module title (e.g., Module 5: Team Playbooks)"
                              className="flex-1 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                            />
                            <button
                              type="button"
                              disabled={addingModuleCourseId === course.id}
                              onClick={() => handleAddModule(course.id)}
                              className="px-4 py-2 rounded bg-surface-container-lowest border border-outline-variant text-primary hover:border-primary font-label text-label-md cursor-pointer disabled:opacity-60"
                            >
                              {addingModuleCourseId === course.id ? "Adding..." : "+ Add Module"}
                            </button>
                          </div>
                        </div>

                        {/* Add Lesson Form */}
                        <form
                          onSubmit={(e) => handleAddLesson(e, course)}
                          className="p-4 rounded-md bg-surface-container-lowest border border-outline-variant flex flex-col gap-3"
                        >
                          <h3 className="font-title text-title-md text-on-surface">
                            Add New Lesson
                          </h3>
                          {course.modules.length === 0 ? (
                            <p className="font-body text-body-sm text-on-surface-variant">
                              Create a module above first before adding lessons.
                            </p>
                          ) : (
                            <>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="flex flex-col gap-1">
                                  <label
                                    htmlFor={`add-lesson-module-${course.id}`}
                                    className="font-label text-label-sm text-on-surface"
                                  >
                                    Target Module
                                  </label>
                                  <select
                                    id={`add-lesson-module-${course.id}`}
                                    value={effectiveModuleId}
                                    onChange={(e) => setTargetModuleId(e.target.value)}
                                    className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                                  >
                                    {course.modules.map((m) => (
                                      <option key={m.id} value={m.id}>
                                        {m.title}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="flex flex-col gap-1">
                                  <label
                                    htmlFor={`add-lesson-title-${course.id}`}
                                    className="font-label text-label-sm text-on-surface"
                                  >
                                    Lesson Title
                                  </label>
                                  <input
                                    id={`add-lesson-title-${course.id}`}
                                    type="text"
                                    required
                                    value={lessonTitle}
                                    onChange={(e) => setLessonTitle(e.target.value)}
                                    placeholder="Lesson title (e.g., 5.1 Team Audit)"
                                    className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                                  />
                                </div>
                                <div className="flex flex-col gap-1">
                                  <label
                                    htmlFor={`add-lesson-duration-${course.id}`}
                                    className="font-label text-label-sm text-on-surface"
                                  >
                                    Duration
                                  </label>
                                  <input
                                    id={`add-lesson-duration-${course.id}`}
                                    type="text"
                                    value={lessonDuration}
                                    onChange={(e) => setLessonDuration(e.target.value)}
                                    placeholder="18:00"
                                    className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm focus:border-primary focus:ring-primary"
                                  />
                                </div>
                              </div>
                              <div className="flex flex-col gap-1">
                                <label
                                  htmlFor={`add-lesson-video-${course.id}`}
                                  className="font-label text-label-sm text-on-surface"
                                >
                                  Video URL (Optional)
                                </label>
                                <input
                                  id={`add-lesson-video-${course.id}`}
                                  type="url"
                                  value={lessonVideoUrl}
                                  onChange={(e) => setLessonVideoUrl(e.target.value)}
                                  placeholder="Optional YouTube / Vimeo / MP4 URL"
                                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                                />
                              </div>
                              <div className="flex flex-col gap-1">
                                <label
                                  htmlFor={`add-lesson-notes-${course.id}`}
                                  className="font-label text-label-sm text-on-surface"
                                >
                                  Lesson Notes (Markdown)
                                </label>
                                <textarea
                                  id={`add-lesson-notes-${course.id}`}
                                  rows={2}
                                  value={lessonNotes}
                                  onChange={(e) => setLessonNotes(e.target.value)}
                                  placeholder="Structured lesson markdown notes..."
                                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                                />
                              </div>
                              <label className="inline-flex items-center gap-2 self-start cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={lessonIsFree}
                                  onChange={(e) => setLessonIsFree(e.target.checked)}
                                  className="rounded border-outline-variant text-primary focus:ring-primary"
                                />
                                <span className="font-label text-label-sm text-on-surface">
                                  Free preview lesson
                                </span>
                              </label>
                              <button
                                type="submit"
                                disabled={addingLesson}
                                className="self-start px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer disabled:opacity-60"
                              >
                                {addingLesson ? "Publishing..." : "Publish Lesson"}
                              </button>
                            </>
                          )}
                        </form>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Right Form: Create New Course */}
          <aside className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Create New Course
            </h2>
            <form onSubmit={handleCreateCourse} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="create-course-title"
                  className="font-label text-label-md text-on-surface"
                >
                  Course Title
                </label>
                <input
                  id="create-course-title"
                  type="text"
                  required
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                  placeholder="e.g., Applied AI Support Systems"
                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="create-course-subtitle"
                  className="font-label text-label-md text-on-surface"
                >
                  Course Summary
                </label>
                <textarea
                  id="create-course-subtitle"
                  rows={3}
                  required
                  value={newCourseSubtitle}
                  onChange={(e) => setNewCourseSubtitle(e.target.value)}
                  placeholder="Clear 1-2 sentence outcome summary"
                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="create-course-category"
                    className="font-label text-label-md text-on-surface"
                  >
                    Category
                  </label>
                  <input
                    id="create-course-category"
                    type="text"
                    required
                    value={newCourseCategory}
                    onChange={(e) => setNewCourseCategory(e.target.value)}
                    placeholder="AI & Automation"
                    className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="create-course-price"
                    className="font-label text-label-md text-on-surface"
                  >
                    Price (₹)
                  </label>
                  <input
                    id="create-course-price"
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={newCoursePrice}
                    onChange={(e) => setNewCoursePrice(e.target.value)}
                    placeholder="79"
                    className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm focus:border-primary focus:ring-primary"
                  />
                </div>
              </div>

              <CoverArtworkPicker
                id="create-course-cover"
                value={newCourseImageUrl}
                onChange={setNewCourseImageUrl}
              />

              <button
                type="submit"
                disabled={creatingCourse}
                className="w-full py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer disabled:opacity-60"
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
            {data.webinars.length === 0 ? (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-8 text-center flex flex-col items-center gap-2">
                <p className="font-title text-title-md text-on-surface">No webinars scheduled yet</p>
                <p className="font-body text-body-md text-on-surface-variant">
                  Schedule your first live workshop using the form on the right.
                </p>
              </div>
            ) : (
              data.webinars.map((w) => {
                const registrantsOpen = Boolean(openRegistrantsIds[w.id]);
                const editingWebinar = editingWebinarId === w.id && webinarDraft !== null;
                const registrantCount = w.registrations?.length ?? w._count.registrations;

                return (
                  <div
                    key={w.id}
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-mono-md text-primary">{w.dateLabel}</span>
                        {!w.published && (
                          <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-label-sm">
                            Draft
                          </span>
                        )}
                      </div>
                      <select
                        aria-label={`Status for ${w.title}`}
                        value={w.status}
                        onChange={(e) =>
                          handleUpdateWebinarStatus(w.id, e.target.value as WebinarStatus)
                        }
                        className="rounded border border-outline-variant bg-surface-container-low text-on-surface font-label text-label-sm focus:border-primary focus:ring-primary"
                      >
                        <option value="UPCOMING">UPCOMING</option>
                        <option value="LIVE">LIVE</option>
                        <option value="REPLAY">REPLAY</option>
                      </select>
                    </div>

                    <h2 className="font-headline text-headline-sm text-on-surface">{w.title}</h2>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {w.description}
                    </p>

                    {w.status === "REPLAY" && !w.replayUrl && (
                      <p className="font-body text-body-sm text-tertiary">
                        Replay status active — open Edit Webinar to attach a replay video URL.
                      </p>
                    )}

                    <div className="pt-3 border-t border-outline-variant flex flex-wrap items-center justify-between gap-3">
                      <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                        {w.seatsBooked} / {pluralize(w.seatsTotal, "seat")} booked ·{" "}
                        {formatPrice(w.priceCents)}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenRegistrantsIds((prev) => ({
                              ...prev,
                              [w.id]: !prev[w.id],
                            }))
                          }
                          aria-expanded={registrantsOpen}
                          className={`px-3 py-1.5 rounded border font-label text-label-sm cursor-pointer ${
                            registrantsOpen
                              ? "border-primary bg-surface-container text-primary"
                              : "border-outline-variant bg-surface-container-low text-on-surface hover:border-primary hover:text-primary"
                          }`}
                        >
                          Registrants ({registrantCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditingWebinar(w)}
                          className="px-3 py-1.5 rounded border border-outline-variant bg-surface-container-low text-primary hover:border-primary font-label text-label-sm cursor-pointer"
                        >
                          {editingWebinar ? "Close Editor" : "Edit Webinar"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingDelete({
                              kind: "webinar",
                              id: w.id,
                              title: w.title,
                              detail:
                                "All attendee registrations and session Q&A entries will be removed.",
                            })
                          }
                          className="px-3 py-1.5 rounded border border-outline-variant text-error hover:bg-error-container hover:text-on-error-container font-label text-label-sm cursor-pointer"
                        >
                          Delete Webinar
                        </button>
                        <Link
                          href={`/webinars/${w.slug}`}
                          className="font-label text-label-md text-primary hover:underline ml-1"
                        >
                          Open Waiting Room →
                        </Link>
                      </div>
                    </div>

                    {/* Webinar Registrants List */}
                    {registrantsOpen && (
                      <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-title text-title-md text-on-surface">
                            Registered Attendees ({pluralize(registrantCount, "registrant")})
                          </h3>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenRegistrantsIds((prev) => ({ ...prev, [w.id]: false }))
                            }
                            className="font-label text-label-sm text-on-surface-variant hover:text-primary cursor-pointer"
                          >
                            Close
                          </button>
                        </div>
                        {w.registrations.length === 0 ? (
                          <p className="font-body text-body-sm text-on-surface-variant">
                            No attendees registered yet.
                          </p>
                        ) : (
                          <div className="overflow-x-auto rounded border border-outline-variant bg-surface-container-lowest">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-outline-variant bg-surface-container">
                                  <th className="px-4 py-2 font-label text-label-sm text-on-surface-variant">
                                    Attendee
                                  </th>
                                  <th className="px-4 py-2 font-label text-label-sm text-on-surface-variant">
                                    Email
                                  </th>
                                  <th className="px-4 py-2 font-label text-label-sm text-on-surface-variant">
                                    Registered
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-outline-variant">
                                {w.registrations.map((reg) => (
                                  <tr key={reg.id} className="text-body-sm">
                                    <td className="px-4 py-2 font-title text-on-surface">
                                      {reg.user.name}
                                    </td>
                                    <td className="px-4 py-2 font-body text-on-surface-variant">
                                      {reg.user.email}
                                    </td>
                                    <td className="px-4 py-2 font-mono text-on-surface-variant tabular-nums">
                                      {new Date(reg.createdAt).toLocaleDateString()}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Inline Edit Webinar Form */}
                    {editingWebinar && webinarDraft && (
                      <form
                        onSubmit={(e) => handleSaveWebinar(e, w.id)}
                        className="p-4 rounded-md bg-surface-container-low border border-primary/40 flex flex-col gap-3"
                      >
                        <h3 className="font-title text-title-md text-on-surface">
                          Edit Webinar Details
                        </h3>

                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor={`edit-webinar-title-${w.id}`}
                            className="font-label text-label-sm text-on-surface"
                          >
                            Webinar Title
                          </label>
                          <input
                            id={`edit-webinar-title-${w.id}`}
                            type="text"
                            required
                            value={webinarDraft.title}
                            onChange={(e) =>
                              setWebinarDraft({ ...webinarDraft, title: e.target.value })
                            }
                            className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                          />
                        </div>

                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor={`edit-webinar-desc-${w.id}`}
                            className="font-label text-label-sm text-on-surface"
                          >
                            Session Description
                          </label>
                          <textarea
                            id={`edit-webinar-desc-${w.id}`}
                            rows={3}
                            required
                            value={webinarDraft.description}
                            onChange={(e) =>
                              setWebinarDraft({ ...webinarDraft, description: e.target.value })
                            }
                            className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor={`edit-webinar-date-${w.id}`}
                              className="font-label text-label-sm text-on-surface"
                            >
                              Date &amp; Time Label
                            </label>
                            <input
                              id={`edit-webinar-date-${w.id}`}
                              type="text"
                              required
                              value={webinarDraft.dateLabel}
                              onChange={(e) =>
                                setWebinarDraft({ ...webinarDraft, dateLabel: e.target.value })
                              }
                              className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm focus:border-primary focus:ring-primary"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor={`edit-webinar-price-${w.id}`}
                              className="font-label text-label-sm text-on-surface"
                            >
                              Price (₹)
                            </label>
                            <input
                              id={`edit-webinar-price-${w.id}`}
                              type="number"
                              min={0}
                              step="0.01"
                              required
                              value={webinarDraft.priceUsd}
                              onChange={(e) =>
                                setWebinarDraft({ ...webinarDraft, priceUsd: e.target.value })
                              }
                              className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm focus:border-primary focus:ring-primary"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor={`edit-webinar-seats-${w.id}`}
                              className="font-label text-label-sm text-on-surface"
                            >
                              Seat Limit
                            </label>
                            <input
                              id={`edit-webinar-seats-${w.id}`}
                              type="number"
                              min={1}
                              required
                              value={webinarDraft.seatsTotal}
                              onChange={(e) =>
                                setWebinarDraft({ ...webinarDraft, seatsTotal: e.target.value })
                              }
                              className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm focus:border-primary focus:ring-primary"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor={`edit-webinar-meeting-${w.id}`}
                              className="font-label text-label-sm text-on-surface"
                            >
                              Live Meeting URL
                            </label>
                            <input
                              id={`edit-webinar-meeting-${w.id}`}
                              type="url"
                              value={webinarDraft.meetingUrl}
                              onChange={(e) =>
                                setWebinarDraft({ ...webinarDraft, meetingUrl: e.target.value })
                              }
                              className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor={`edit-webinar-replay-${w.id}`}
                              className="font-label text-label-sm text-on-surface"
                            >
                              Replay URL {webinarDraft.status === "REPLAY" ? "(Recommended)" : ""}
                            </label>
                            <input
                              id={`edit-webinar-replay-${w.id}`}
                              type="url"
                              value={webinarDraft.replayUrl}
                              onChange={(e) =>
                                setWebinarDraft({ ...webinarDraft, replayUrl: e.target.value })
                              }
                              placeholder="https://video.skill365.edu/replays/..."
                              className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor={`edit-webinar-status-${w.id}`}
                              className="font-label text-label-sm text-on-surface"
                            >
                              Session Status
                            </label>
                            <select
                              id={`edit-webinar-status-${w.id}`}
                              value={webinarDraft.status}
                              onChange={(e) =>
                                setWebinarDraft({
                                  ...webinarDraft,
                                  status: e.target.value as WebinarStatus,
                                })
                              }
                              className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-sm focus:border-primary focus:ring-primary"
                            >
                              <option value="UPCOMING">UPCOMING</option>
                              <option value="LIVE">LIVE</option>
                              <option value="REPLAY">REPLAY</option>
                            </select>
                          </div>

                          <label className="inline-flex items-center gap-2 sm:pt-5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={webinarDraft.published}
                              onChange={(e) =>
                                setWebinarDraft({ ...webinarDraft, published: e.target.checked })
                              }
                              className="rounded border-outline-variant text-primary focus:ring-primary"
                            />
                            <span className="font-label text-label-sm text-on-surface">
                              Published in catalog
                            </span>
                          </label>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="submit"
                            disabled={savingWebinarId === w.id}
                            className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer disabled:opacity-60"
                          >
                            {savingWebinarId === w.id ? "Saving..." : "Save Webinar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingWebinarId(null);
                              setWebinarDraft(null);
                            }}
                            className="px-4 py-2 rounded border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <aside className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Schedule Live Webinar
            </h2>
            <form onSubmit={handleCreateWebinar} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="create-webinar-title"
                  className="font-label text-label-md text-on-surface"
                >
                  Webinar Title
                </label>
                <input
                  id="create-webinar-title"
                  type="text"
                  required
                  value={webinarTitle}
                  onChange={(e) => setWebinarTitle(e.target.value)}
                  placeholder="e.g., Live Prompt Audit & Architecture Clinic"
                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="create-webinar-description"
                  className="font-label text-label-md text-on-surface"
                >
                  Session Description
                </label>
                <textarea
                  id="create-webinar-description"
                  rows={3}
                  required
                  value={webinarDesc}
                  onChange={(e) => setWebinarDesc(e.target.value)}
                  placeholder="Session description & key takeaways"
                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="create-webinar-date"
                  className="font-label text-label-md text-on-surface"
                >
                  Date &amp; Time Label
                </label>
                <input
                  id="create-webinar-date"
                  type="text"
                  required
                  value={webinarDateLabel}
                  onChange={(e) => setWebinarDateLabel(e.target.value)}
                  placeholder="Dec 28, 2026 · 1:00 PM EST"
                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="create-webinar-price"
                    className="font-label text-label-md text-on-surface"
                  >
                    Price (₹)
                  </label>
                  <input
                    id="create-webinar-price"
                    type="number"
                    min={0}
                    step="0.01"
                    value={webinarPrice}
                    onChange={(e) => setWebinarPrice(e.target.value)}
                    placeholder="0 (Free)"
                    className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm focus:border-primary focus:ring-primary"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="create-webinar-seats"
                    className="font-label text-label-md text-on-surface"
                  >
                    Seat Limit
                  </label>
                  <input
                    id="create-webinar-seats"
                    type="number"
                    min={1}
                    required
                    value={webinarSeats}
                    onChange={(e) => setWebinarSeats(e.target.value)}
                    placeholder="60"
                    className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm focus:border-primary focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="create-webinar-url"
                  className="font-label text-label-md text-on-surface"
                >
                  Live Meeting URL
                </label>
                <input
                  id="create-webinar-url"
                  type="url"
                  required
                  value={webinarUrl}
                  onChange={(e) => setWebinarUrl(e.target.value)}
                  placeholder="https://meet.skill365.edu/live-session"
                  className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm focus:border-primary focus:ring-primary"
                />
              </div>

              <button
                type="submit"
                disabled={creatingWebinar}
                className="w-full py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer disabled:opacity-60"
              >
                {creatingWebinar ? "Scheduling..." : "Publish Live Webinar"}
              </button>
            </form>
          </aside>
        </div>
      )}

      {/* Tab 3: Student Q&A Inbox */}
      {activeTab === "qa" && (
        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: "All" },
                { id: "pending", label: "Pending" },
                { id: "answered", label: "Answered" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={qaFilter === f.id}
                onClick={() => setQaFilter(f.id)}
                className={`px-3.5 py-1.5 rounded-full font-label text-label-md cursor-pointer ${
                  qaFilter === f.id
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:text-primary"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-8 text-center">
              <p className="font-body text-body-md text-on-surface-variant">
                No questions match this filter right now.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filteredQuestions.map((q) => {
                const isEditingAnswer = editingAnswerId === q.id;
                return (
                  <div
                    key={q.id}
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {q.lesson ? (
                        <Link
                          href={`/learn/${q.lesson.module.course.slug}?lesson=${q.lesson.id}`}
                          className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline"
                        >
                          <span
                            className="material-symbols-outlined text-[16px]"
                            aria-hidden="true"
                          >
                            play_circle
                          </span>
                          {q.lesson.module.course.title} · {q.lesson.title}
                        </Link>
                      ) : q.webinar ? (
                        <Link
                          href={`/webinars/${q.webinar.slug}`}
                          className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline"
                        >
                          <span
                            className="material-symbols-outlined text-[16px]"
                            aria-hidden="true"
                          >
                            videocam
                          </span>
                          Webinar · {q.webinar.title}
                        </Link>
                      ) : (
                        <span className="font-label text-label-md text-primary">
                          General Question
                        </span>
                      )}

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
                      <div className="p-4 rounded bg-surface-container-low border border-outline-variant flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-label text-label-sm text-primary">
                            Published Answer ({q.responder?.name || "Trainer"})
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditingAnswer) {
                                setEditingAnswerId(null);
                                setEditAnswerDraft("");
                              } else {
                                setEditingAnswerId(q.id);
                                setEditAnswerDraft(q.answer || "");
                              }
                            }}
                            className="font-label text-label-sm text-primary hover:underline cursor-pointer"
                          >
                            {isEditingAnswer ? "Cancel Edit" : "Edit Answer"}
                          </button>
                        </div>

                        {isEditingAnswer ? (
                          <div className="flex flex-col gap-2.5 pt-1">
                            <textarea
                              rows={3}
                              value={editAnswerDraft}
                              onChange={(e) => setEditAnswerDraft(e.target.value)}
                              aria-label="Edit published answer"
                              className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={savingAnswerId === q.id}
                                onClick={() => handleSaveEditedAnswer(q.id)}
                                className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer disabled:opacity-60"
                              >
                                {savingAnswerId === q.id ? "Saving..." : "Save Answer"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAnswerId(null);
                                  setEditAnswerDraft("");
                                }}
                                className="px-4 py-2 rounded border border-outline-variant text-on-surface-variant font-label text-label-md cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="font-body text-body-md text-on-surface whitespace-pre-line">
                            {q.answer}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3 pt-2">
                        <label
                          htmlFor={`qa-reply-${q.id}`}
                          className="font-label text-label-sm text-on-surface"
                        >
                          Trainer Reply
                        </label>
                        <textarea
                          id={`qa-reply-${q.id}`}
                          rows={3}
                          value={replyDrafts[q.id] || ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          placeholder="Write your trainer answer..."
                          className="w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                        />
                        <button
                          type="button"
                          disabled={savingAnswerId === q.id}
                          onClick={() => handleAnswerQuestion(q.id)}
                          className="self-start px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer disabled:opacity-60"
                        >
                          {savingAnswerId === q.id ? "Sending..." : "Send Answer"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Reusable Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => {
            if (!deleting) setPendingDelete(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
            className="w-full max-w-md rounded-lg bg-surface-container-lowest border border-outline-variant p-6 shadow-xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-error-container text-on-error-container shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  warning
                </span>
              </span>
              <div className="flex flex-col gap-1">
                <h2
                  id="confirm-delete-title"
                  className="font-headline text-headline-sm text-on-surface"
                >
                  Delete {pendingDelete.kind === "course"
                    ? "Course"
                    : pendingDelete.kind === "module"
                    ? "Module"
                    : pendingDelete.kind === "lesson"
                    ? "Lesson"
                    : "Webinar"}
                </h2>
                <p className="font-body text-body-md text-on-surface">
                  Are you sure you want to delete &ldquo;{pendingDelete.title}&rdquo;? This cannot
                  be undone.
                </p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {pendingDelete.detail}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary font-label text-label-md cursor-pointer disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded bg-error text-on-error hover:opacity-90 font-label text-label-md cursor-pointer disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
