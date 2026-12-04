"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";

interface DashboardResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    studyStreak: number;
  };
  stats: {
    enrolledCourses: number;
    completedLessons: number;
    totalLessons: number;
    studyStreak: number;
  };
  spotlight: {
    progressPercent: number;
    completedLessons: number;
    totalLessons: number;
    nextLesson: { id: string; title: string; duration: string } | null;
    course: {
      slug: string;
      title: string;
      imageUrl: string;
    };
  } | null;
  enrollments: Array<{
    id: string;
    progressPercent: number;
    certificateCode: string | null;
    completedLessons: number;
    totalLessons: number;
    course: {
      slug: string;
      title: string;
      category: string;
      imageUrl: string;
      instructor: { name: string };
    };
  }>;
  downloads: Array<{
    id: string;
    licenseTier: string;
    product: {
      slug: string;
      kind: "TEMPLATE" | "PROMPT_LIBRARY" | "BUNDLE";
      icon: string;
      title: string;
      subtitle: string;
    };
  }>;
  webinars: Array<{
    id: string;
    webinar: {
      slug: string;
      title: string;
      dateLabel: string;
      icon: string;
      host: { name: string };
    };
  }>;
}

type DashTab = "all" | "courses" | "downloads" | "webinars";

export default function LearningDashboardPage() {
  const router = useRouter();
  const { user, authLoading } = useApp();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<DashTab>("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/signin");
      return;
    }

    fetch("/api/learner/dashboard", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as DashboardResponse;
      })
      .then((json) => {
        setData(json);
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, router]);

  if (authLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="animate-pulse flex flex-col gap-6">
          <div className="h-10 w-64 bg-surface-container rounded" />
          <div className="h-44 w-full bg-surface-container rounded-lg" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-48 bg-surface-container rounded-lg" />
            <div className="h-48 bg-surface-container rounded-lg" />
            <div className="h-48 bg-surface-container rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const firstName = data.user.name.split(" ")[0];
  const activeRole = user?.role ?? data.user.role;
  const isStaff = activeRole === "TRAINER" || activeRole === "ADMIN";
  const effectiveStreak = data.stats.enrolledCourses === 0 ? 0 : data.stats.studyStreak;

  const q = searchQuery.trim().toLowerCase();
  const filteredEnrollments = !q
    ? data.enrollments
    : data.enrollments.filter(
        (item) =>
          item.course.title.toLowerCase().includes(q) ||
          item.course.category.toLowerCase().includes(q) ||
          item.course.instructor.name.toLowerCase().includes(q)
      );

  const filteredDownloads = !q
    ? data.downloads
    : data.downloads.filter(
        (dl) =>
          dl.product.title.toLowerCase().includes(q) ||
          dl.product.subtitle.toLowerCase().includes(q) ||
          dl.licenseTier.toLowerCase().includes(q)
      );

  const filteredWebinars = !q
    ? data.webinars
    : data.webinars.filter(
        (reg) =>
          reg.webinar.title.toLowerCase().includes(q) ||
          reg.webinar.host.name.toLowerCase().includes(q) ||
          reg.webinar.dateLabel.toLowerCase().includes(q)
      );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-10 w-full">
      {/* Staff Quick-Switch Banner */}
      {isStaff && (
        <div className="bg-surface-container-low border border-outline-variant rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container-lowest text-primary border border-outline-variant shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {activeRole === "ADMIN" ? "admin_panel_settings" : "co_present"}
              </span>
            </span>
            <p className="font-body text-body-md text-on-surface">
              {activeRole === "ADMIN"
                ? "Signed in with Administrator access. Manage catalog pricing, orders, and user roles in the Admin Console."
                : "Signed in with Trainer access. Manage your courses, lessons, webinars, and student Q&A in Trainer Studio."}
            </p>
          </div>

          <Link
            href={activeRole === "ADMIN" ? "/admin" : "/trainer"}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
            {activeRole === "ADMIN" ? "Open Admin Console" : "Open Trainer Studio"}
          </Link>
        </div>
      )}

      {/* Header + 3 Metric Cards */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest text-primary border border-outline-variant">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              person
            </span>
            <span className="font-label text-label-md">Student Workspace</span>
          </span>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
            Welcome back, {firstName}
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant text-pretty">
            Pick up your active lessons, access digital downloads, and manage upcoming live webinars.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg px-4 sm:px-5 py-4 flex flex-col gap-1">
            <span className="font-headline text-headline-md text-primary tabular-nums">
              {data.stats.enrolledCourses}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Enrolled Courses
            </span>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg px-4 sm:px-5 py-4 flex flex-col gap-1">
            <span className="font-headline text-headline-md text-primary tabular-nums">
              {data.stats.completedLessons} / {data.stats.totalLessons}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Lessons Done
            </span>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-lg px-4 sm:px-5 py-4 flex flex-col gap-1">
            <span className="font-headline text-headline-md text-primary tabular-nums">
              {effectiveStreak} {effectiveStreak === 1 ? "day" : "days"}
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Study Streak
            </span>
          </div>
        </div>
      </section>

      {/* Continue Learning Spotlight */}
      {data.spotlight && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5">
            <img
              src={data.spotlight.course.imageUrl}
              alt={data.spotlight.course.title}
              className="w-full aspect-video object-cover rounded-lg border border-outline-variant"
            />
          </div>
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md">
                Continue Learning
              </span>
              <span className="font-mono text-mono-md text-primary tabular-nums">
                {data.spotlight.progressPercent}% Complete
              </span>
            </div>
            <h2 className="font-headline text-headline-md text-on-surface">
              {data.spotlight.course.title}
            </h2>
            {data.spotlight.nextLesson && (
              <p className="font-body text-body-md text-on-surface-variant">
                Next up: {data.spotlight.nextLesson.title} ({data.spotlight.nextLesson.duration})
              </p>
            )}
            <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${data.spotlight.progressPercent}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <Link
                href={
                  data.spotlight.nextLesson
                    ? `/learn/${data.spotlight.course.slug}?lesson=${data.spotlight.nextLesson.id}`
                    : `/learn/${data.spotlight.course.slug}`
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  play_arrow
                </span>
                Resume Lesson
              </Link>
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {data.spotlight.completedLessons} of {data.spotlight.totalLessons} lessons completed
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Search + Account Link + Filter Tabs */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              aria-label="Filter enrolled courses and digital downloads"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your courses or digital downloads..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
            />
          </div>

          <Link
            href="/account"
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest text-primary border border-outline-variant hover:border-primary hover:bg-surface-container-low font-label text-label-md transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              manage_accounts
            </span>
            Profile &amp; Orders
          </Link>
        </div>

        <div
          role="tablist"
          aria-label="Dashboard sections"
          className="self-start inline-flex flex-wrap items-center gap-2 p-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant"
        >
          {(
            [
              { id: "all", label: "All Learning" },
              { id: "courses", label: "My Courses" },
              { id: "downloads", label: "Digital Downloads" },
              { id: "webinars", label: "Webinars" },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
                  selected
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-primary hover:bg-surface-container-low"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* My Enrolled Courses */}
      {(activeTab === "all" || activeTab === "courses") && (
        <section className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">
              My Enrolled Courses
            </h2>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {filteredEnrollments.length}{" "}
              {filteredEnrollments.length === 1 ? "active enrollment" : "active enrollments"}
            </span>
          </div>

          {data.enrollments.length === 0 ? (
            <div className="p-8 rounded-lg bg-surface-container-lowest border border-outline-variant text-center flex flex-col items-center gap-3">
              <p className="font-body text-body-md text-on-surface-variant">
                You haven’t enrolled in any courses yet.
              </p>
              <Link
                href="/#courses"
                className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md"
              >
                Explore Recorded Courses
              </Link>
            </div>
          ) : filteredEnrollments.length === 0 ? (
            <div className="p-6 rounded-lg bg-surface-container-lowest border border-outline-variant text-center flex flex-col items-center gap-3">
              <p className="font-body text-body-md text-on-surface-variant">
                No enrolled courses match &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="px-4 py-1.5 rounded border border-outline-variant text-primary font-label text-label-md cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEnrollments.map((item) => {
                const isDone = item.progressPercent >= 100 && item.certificateCode;
                return (
                  <article
                    key={item.id}
                    className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-video bg-surface-container-low border-b border-outline-variant overflow-hidden">
                        <img
                          src={item.course.imageUrl}
                          alt={item.course.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                              isDone
                                ? "bg-primary text-on-primary"
                                : "bg-surface-container-low text-primary border border-outline-variant"
                            }`}
                          >
                            {isDone ? "Completed" : "In Progress"}
                          </span>
                          <span className="font-mono text-mono-md text-primary tabular-nums">
                            {item.progressPercent}%
                          </span>
                        </div>
                        <h3 className="font-title text-title-lg text-on-surface">
                          {item.course.title}
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                          {isDone
                            ? `${item.completedLessons} of ${item.totalLessons} lessons · Certificate ready`
                            : `${item.completedLessons} of ${item.totalLessons} lessons completed`}
                        </p>
                        <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${item.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="px-5 py-4 bg-surface-container-low border-t border-outline-variant flex items-center gap-2">
                      {isDone ? (
                        <Link
                          href={`/certificates/${item.certificateCode}`}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            workspace_premium
                          </span>
                          View Certificate
                        </Link>
                      ) : (
                        <Link
                          href={`/learn/${item.course.slug}`}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            play_arrow
                          </span>
                          Resume Course
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Digital Downloads */}
      {(activeTab === "all" || activeTab === "downloads") && (
        <section className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">
              Digital Downloads
            </h2>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {filteredDownloads.length} {filteredDownloads.length === 1 ? "item" : "items"}
            </span>
          </div>

          {data.downloads.length === 0 ? (
            <div className="p-6 rounded-lg bg-surface-container-lowest border border-outline-variant text-center font-body text-body-md text-on-surface-variant">
              No digital products unlocked yet.{" "}
              <Link href="/#products" className="text-primary font-label hover:underline">
                Browse Digital Products
              </Link>
            </div>
          ) : filteredDownloads.length === 0 ? (
            <div className="p-6 rounded-lg bg-surface-container-lowest border border-outline-variant text-center flex flex-col items-center gap-3">
              <p className="font-body text-body-md text-on-surface-variant">
                No digital downloads match &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="px-4 py-1.5 rounded border border-outline-variant text-primary font-label text-label-md cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDownloads.map((dl) => {
                const accessHref =
                  dl.product.kind === "PROMPT_LIBRARY"
                    ? `/downloads/prompts/${dl.product.slug}`
                    : dl.product.kind === "TEMPLATE"
                    ? `/downloads/templates/${dl.product.slug}`
                    : `/products/bundles/${dl.product.slug}`;
                return (
                  <div
                    key={dl.id}
                    className="p-5 rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-wrap items-center justify-between gap-4 shadow-sm"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-surface-container-low text-primary shrink-0">
                        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                          {dl.product.icon}
                        </span>
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-on-surface truncate">
                          {dl.product.title}
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-variant truncate">
                          {dl.product.subtitle} · {dl.licenseTier} License
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        href={accessHref}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface-container-low text-primary border border-outline-variant hover:border-primary font-label text-label-md"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          open_in_new
                        </span>
                        Access
                      </Link>
                      <a
                        href={`/api/downloads/${dl.product.slug}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          download
                        </span>
                        Download
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Registered Webinars */}
      {(activeTab === "all" || activeTab === "webinars") && (
        <section className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">
              Registered Webinars
            </h2>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {filteredWebinars.length} upcoming
            </span>
          </div>

          {data.webinars.length === 0 ? (
            <div className="p-6 rounded-lg bg-surface-container-lowest border border-outline-variant text-center font-body text-body-md text-on-surface-variant">
              No webinar seats reserved yet.{" "}
              <Link href="/#webinars" className="text-primary font-label hover:underline">
                View Upcoming Webinars
              </Link>
            </div>
          ) : filteredWebinars.length === 0 ? (
            <div className="p-6 rounded-lg bg-surface-container-lowest border border-outline-variant text-center flex flex-col items-center gap-3">
              <p className="font-body text-body-md text-on-surface-variant">
                No registered webinars match &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="px-4 py-1.5 rounded border border-outline-variant text-primary font-label text-label-md cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filteredWebinars.map((reg) => (
                <div
                  key={reg.id}
                  className="p-6 rounded-lg bg-surface-container-lowest border border-outline-variant shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-md">
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          {reg.webinar.icon}
                        </span>
                        Seat Confirmed
                      </span>
                      <span className="font-mono text-mono-md text-primary tabular-nums">
                        {reg.webinar.dateLabel}
                      </span>
                    </div>
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      {reg.webinar.title}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Hosted by {reg.webinar.host.name} · Live Q&amp;A + Replay Included
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <Link
                      href={`/webinars/${reg.webinar.slug}`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        video_call
                      </span>
                      Join Waiting Room
                    </Link>
                    <a
                      href={`/api/webinars/${reg.webinar.slug}/ics`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-surface-container-low text-primary border border-outline-variant hover:border-primary font-label text-label-md"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        calendar_add_on
                      </span>
                      Add to Calendar
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
