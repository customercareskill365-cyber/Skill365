import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";
import { CourseCheckoutPanel } from "@/components/checkout/CourseCheckoutPanel";

export const dynamic = "force-dynamic";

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
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Recorded Courses</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Column: Course Overview, Outcomes & Syllabus */}
        <div className="lg:col-span-7 flex flex-col gap-8">
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
            <div className="aspect-video w-full bg-surface-container-low border-b border-outline-variant overflow-hidden">
              <img
                src={course.imageUrl}
                alt={course.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-surface-container-low text-primary border border-outline-variant">
                  <span className="font-label text-label-md">{course.category}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-body text-body-sm text-on-surface-variant tabular-nums">
                  <span
                    className="material-symbols-outlined text-[16px] text-primary"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    star
                  </span>
                  <span>
                    {course.rating.toFixed(1)} ({course.reviewCount} reviews)
                  </span>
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
                <span className="font-mono text-mono-md text-primary">{course.updatedLabel}</span>
              </div>
            </div>
          </section>

          {/* What You Will Learn */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-on-surface">What You Will Learn</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {outcomes.map((outcome) => (
                <li key={outcome} className="flex items-start gap-2.5">
                  <span
                    className="material-symbols-outlined text-[20px] text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                  <span className="font-body text-body-md text-on-surface-variant">{outcome}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Course Syllabus */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-headline text-headline-md text-on-surface">Course Syllabus</h2>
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
                      <span
                        className="material-symbols-outlined text-[20px] text-primary"
                        aria-hidden="true"
                      >
                        {mod.icon}
                      </span>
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
                          <span
                            className="material-symbols-outlined text-[18px] text-primary shrink-0"
                            aria-hidden="true"
                          >
                            {lesson.isFree || enrollment ? "play_circle" : "lock"}
                          </span>
                          <span className="truncate">{lesson.title}</span>
                          {lesson.isFree && !enrollment && (
                            <Link
                              href={`/learn/${course.slug}?lesson=${lesson.id}`}
                              className="px-2 py-0.5 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-[11px] shrink-0 hover:bg-primary hover:text-on-primary transition-colors"
                            >
                              Free Preview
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
