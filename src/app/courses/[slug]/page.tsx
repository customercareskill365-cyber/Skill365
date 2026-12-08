import type { Metadata } from "next";
import { catalogMetadata } from "@/lib/page-metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getVideoEmbed, safeJsonParse } from "@/lib/format";
import { CourseCheckoutPanel } from "@/components/checkout/CourseCheckoutPanel";
import { Icon } from "@/components/ui/Icon";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return catalogMetadata("course", slug);
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      instructor: {
        select: { id: true, name: true, title: true, avatarUrl: true },
      },
      launch: { select: { thumbnailVideoUrl: true, previewVideoUrl: true } },
      _count: { select: { resources: true } },
      modules: {
        orderBy: { sortOrder: "asc" },
        include: {
          lessons: {
            orderBy: { sortOrder: "asc" },
            select: { id: true, title: true, duration: true, isFree: true },
          },
        },
      },
    },
  });

  if (!course) {
    notFound();
  }

  const user = await getSessionUser();
  const thumbnailVideo = course.launch?.thumbnailVideoUrl
    ? getVideoEmbed(course.launch.thumbnailVideoUrl)
    : null;
  const previewVideo = course.launch?.previewVideoUrl ? getVideoEmbed(course.launch.previewVideoUrl) : null;
  const enrollment = user
    ? await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
      })
    : null;

  const outcomes = safeJsonParse<string[]>(course.outcomesJson, []);
  const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 w-full">
      <div className="mb-8">
        <Link
          href="/#courses"
          className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:text-primary-container transition-colors duration-state-change"
        >
          <Icon name="arrow_back" className="text-[18px]" />
          <span>Back to courses</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Column: Course Overview, Outcomes & Syllabus */}
        <div className="lg:col-span-7 flex flex-col gap-8">
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden">
            <div className="aspect-video w-full bg-surface-container-low border-b border-outline-variant overflow-hidden">
              {thumbnailVideo?.kind === "video" ? (
                <video
                  src={thumbnailVideo.src}
                  poster={course.imageUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  aria-label={course.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={course.imageUrl}
                  alt={course.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            <div className="p-6 sm:p-8 flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center text-on-surface-variant">
                  <span className="font-label text-label-md">{course.category}</span>
                </span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {course.lessonCountLabel}
                </span>
              </div>

              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
                {course.title}
              </h1>

              <p className="font-body text-body-lg text-on-surface-variant text-pretty">
                {course.subtitle}
              </p>

              <div className="pt-4 border-t border-outline-variant flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src={course.instructor.avatarUrl || "/images/avatar-elena.png"}
                    alt={course.instructor.name}
                    className="w-11 h-11 rounded-full object-cover border border-outline-variant"
                  />
                  <div className="flex flex-col">
                    <span className="font-title text-title-md text-on-surface">
                      {course.instructor.name}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {course.instructor.title || "Skill 365 Instructor"}
                    </span>
                  </div>
                </div>
                <span className="font-body text-body-sm text-on-surface-variant">{course.updatedLabel}</span>
              </div>
            </div>
          </section>

          {/* Preview video (set in the course launch editor) */}
          {previewVideo && previewVideo.kind !== "interactive" && (
            <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-on-surface">Watch the preview</h2>
              {previewVideo.kind === "video" ? (
                <video src={previewVideo.src} poster={course.imageUrl} controls playsInline preload="metadata" className="w-full aspect-video rounded-md bg-black" />
              ) : (
                <iframe
                  src={previewVideo.src}
                  title={`${course.title} preview`}
                  className="w-full aspect-video rounded-md bg-black"
                  allow="accelerometer; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              )}
            </section>
          )}

          {/* What You Will Learn */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-on-surface">What you will learn</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {outcomes.map((outcome) => (
                <li key={outcome} className="flex items-start gap-2.5">
                  <Icon name="check_circle" className="text-[20px] text-primary shrink-0 mt-0.5" />
                  <span className="font-body text-body-md text-on-surface-variant">{outcome}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Course Syllabus */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-headline text-headline-md text-on-surface">Course syllabus</h2>
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {course.modules.length} Modules · {totalLessons} Lessons
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {course.modules.map((mod) => (
                <div
                  key={mod.id}
                  className="border border-outline-variant rounded-md overflow-hidden"
                >
                  <div className="px-4 py-3.5 bg-surface-container-low flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <Icon name={mod.icon} className="text-[20px] text-primary" />
                      <span className="font-title text-title-md text-on-surface">
                        {mod.title}
                      </span>
                    </div>
                    <span className="font-body text-body-sm text-on-surface-variant tabular-nums shrink-0">
                      {mod.lessons.length} lessons
                    </span>
                  </div>
                  <ul className="divide-y divide-outline-variant bg-surface-container-lowest">
                    {mod.lessons.map((lesson) => (
                      <li
                        key={lesson.id}
                        className="px-4 py-3 flex items-center justify-between gap-4 text-body-md"
                      >
                        <div className="flex items-center gap-2.5 text-on-surface-variant min-w-0">
                          <Icon name={lesson.isFree || enrollment ? "play_circle" : "lock"} className="text-[18px] text-primary shrink-0" />
                          <span className="truncate">{lesson.title}</span>
                          {lesson.isFree && !enrollment && (
                            <Link
                              href={`/learn/${course.slug}?lesson=${lesson.id}`}
                              className="font-label text-[11px] shrink-0 transition-colors text-on-surface-variant"
                            >
                              Free preview
                            </Link>
                          )}
                        </div>
                        <span className="font-mono text-mono-md text-on-surface-variant tabular-nums shrink-0">
                          {lesson.duration}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {course._count.resources > 0 && (
            <Link
              href={`/courses/${course.slug}/resources`}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex items-center justify-between gap-4 hover:border-primary transition-colors"
            >
              <span className="flex items-center gap-3">
                <Icon name="folder_open" className="text-[24px] text-primary" />
                <span className="flex flex-col">
                  <span className="font-headline text-headline-sm text-on-surface">Course resources</span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Notes, sources, documents and templates for this course
                  </span>
                </span>
              </span>
              <Icon name="chevron_right" className="text-[22px] text-primary" />
            </Link>
          )}
        </div>

        {/* Right Column: Sticky Order Summary & Prototype Checkout */}
        <CourseCheckoutPanel
          course={{
            id: course.id,
            slug: course.slug,
            title: course.title,
            subtitle: course.subtitle,
            priceCents: course.priceCents,
            lessonCountLabel: course.lessonCountLabel,
            imageUrl: course.imageUrl,
          }}
          alreadyEnrolled={Boolean(enrollment)}
        />
      </div>
    </div>
  );
}
