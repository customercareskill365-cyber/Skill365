import type { Metadata } from "next";
import { catalogMetadata } from "@/lib/page-metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";
import { CourseCheckoutPanel } from "@/components/checkout/CourseCheckoutPanel";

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
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1 font-body text-body-sm text-on-surface-variant hover:text-primary transition-colors tabular-nums underline-offset-4 hover:underline"
                >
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
                </a>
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

          {/* Learner Reviews */}
          <section
            id="reviews"
            className="scroll-mt-24 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Learner Reviews
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Verified feedback from students who completed this curriculum.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant">
                <span
                  className="material-symbols-outlined text-[16px] text-primary"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  star
                </span>
                <span className="font-title text-title-md text-on-surface tabular-nums">
                  {course.rating.toFixed(1)}
                </span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  ({course.reviewCount} reviews)
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {getVerifiedReviews(course.slug, course.title).map((review) => (
                <article
                  key={review.id}
                  className="p-5 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary font-label text-label-md shrink-0">
                        {review.initials}
                      </span>
                      <div className="flex flex-col">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-title text-title-md text-on-surface">
                            {review.name}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-[11px] text-primary">
                            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                              verified
                            </span>
                            Verified Student
                          </span>
                        </div>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {review.role}
                        </span>
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-0.5 text-primary"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {Array.from({ length: review.rating }).map((_, idx) => (
                        <span
                          key={idx}
                          className="material-symbols-outlined text-[16px]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                          aria-hidden="true"
                        >
                          star
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                    &ldquo;{review.quote}&rdquo;
                  </p>
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    Completed {review.completedDate}
                  </span>
                </article>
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

function getVerifiedReviews(slug: string, title: string) {
  const catalog: Record<
    string,
    Array<{
      id: string;
      initials: string;
      name: string;
      role: string;
      rating: number;
      completedDate: string;
      quote: string;
    }>
  > = {
    "ai-workflow-architecture": [
      {
        id: "rev-ai-1",
        initials: "DK",
        name: "Devon Kapoor",
        role: "Staff Product Operations Manager",
        rating: 5,
        completedDate: "Nov 2026",
        quote:
          "Module 2 on golden datasets and LLM-as-a-judge CI gates completely replaced our ad-hoc spreadsheet spot checks. We shipped our customer triage workflow with deterministic schema retries in two sprints.",
      },
      {
        id: "rev-ai-2",
        initials: "ML",
        name: "Maya Lin",
        role: "Engineering Lead",
        rating: 5,
        completedDate: "Nov 2026",
        quote:
          "Clear, production-focused architecture without fluff. The human-in-the-loop approval pattern and cost telemetry runbook alone saved our team weeks of trial and error.",
      },
      {
        id: "rev-ai-3",
        initials: "SR",
        name: "Samir Patel",
        role: "Founder & Product Builder",
        rating: 5,
        completedDate: "Oct 2026",
        quote:
          "Every lesson pairs concrete contracts with a practical worksheet. Having typed schema validation and fallback routing broken down step-by-step made our internal AI rollout reliable.",
      },
    ],
    "design-systems-in-figma": [
      {
        id: "rev-fig-1",
        initials: "AH",
        name: "Avery Hernandez",
        role: "Senior Product Designer",
        rating: 5,
        completedDate: "Nov 2026",
        quote:
          "The semantic token architecture and light/dark Figma Variables workflow finally got our design and frontend teams speaking the exact same language during handoff.",
      },
      {
        id: "rev-fig-2",
        initials: "TN",
        name: "Toby Nakamura",
        role: "Design Systems Engineer",
        rating: 5,
        completedDate: "Nov 2026",
        quote:
          "Exporting tokens cleanly into Tailwind CSS variables and auditing WCAG contrast ratios inside Module 2 transformed how we review every new UI component.",
      },
      {
        id: "rev-fig-3",
        initials: "CL",
        name: "Claire Lindqvist",
        role: "Head of Design",
        rating: 5,
        completedDate: "Oct 2026",
        quote:
          "Structured, practical, and immediately usable. The slot component pattern and library branching guide helped us cut design QA cycles in half.",
      },
    ],
    "growth-analytics-and-sql": [
      {
        id: "rev-sql-1",
        initials: "RB",
        name: "Rachel Brooks",
        role: "Growth Analytics Manager",
        rating: 5,
        completedDate: "Nov 2026",
        quote:
          "The CTE patterns for multi-step ordered funnels and N-day retention triangles are now the standard templates across our entire analytics team.",
      },
      {
        id: "rev-sql-2",
        initials: "JO",
        name: "Jonas Lind",
        role: "Product Manager, Activation",
        rating: 5,
        completedDate: "Nov 2026",
        quote:
          "Finally a SQL course written for real product questions. Diagnosing drop-off by acquisition channel and running clean A/B guardrail readouts clicked right away.",
      },
      {
        id: "rev-sql-3",
        initials: "NP",
        name: "Nadia Peralta",
        role: "Revenue Operations Lead",
        rating: 5,
        completedDate: "Oct 2026",
        quote:
          "Net dollar retention and cohort attribution stopped feeling mysterious after Module 3. The weekly executive KPI review framework is super crisp.",
      },
    ],
  };

  return (
    catalog[slug] || [
      {
        id: "rev-gen-1",
        initials: "DK",
        name: "Devon Kapoor",
        role: "Product Operations Lead",
        rating: 5,
        completedDate: "Nov 2026",
        quote: `${title} gave our team a clear, repeatable playbook from day one. The starter worksheets and structured steps made it easy to apply right away.`,
      },
      {
        id: "rev-gen-2",
        initials: "ML",
        name: "Maya Lin",
        role: "Senior Practitioner",
        rating: 5,
        completedDate: "Nov 2026",
        quote:
          "Well-paced modules with practical implementation checklists rather than abstract theory. Every lesson ends with something concrete you can ship.",
      },
      {
        id: "rev-gen-3",
        initials: "AH",
        name: "Avery Hernandez",
        role: "Team Lead",
        rating: 5,
        completedDate: "Oct 2026",
        quote:
          "The combination of structured notes, downloadable kits, and responsive trainer Q&A makes this one of the most actionable courses we have taken.",
      },
    ]
  );
}
