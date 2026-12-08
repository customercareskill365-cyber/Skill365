import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { Icon } from "@/components/ui/Icon";
import { RESOURCE_KINDS, RESOURCE_KIND_ICONS, RESOURCE_KIND_LABELS, formatBytes } from "@/lib/course-launch";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const course = await prisma.course.findUnique({ where: { slug }, select: { title: true } });
  return { title: course ? `Resources — ${course.title}` : "Resources", robots: { index: false } };
}

function isSafeLink(url: string): boolean {
  return url.startsWith("/") || /^https?:\/\//i.test(url);
}

/** The resource page of one course: notes, extra notes, sources, documents, templates and links. */
export default async function CourseResourcesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await prisma.course.findUnique({
    where: { slug },
    include: {
      launch: true,
      modules: { select: { title: true, lessons: { select: { id: true, title: true } } } },
      resources: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: { file: { select: { id: true, fileName: true, sizeBytes: true, kind: true } } },
      },
    },
  });
  if (!course) notFound();

  const user = await getSessionUser();
  const owner = user && (user.role === "ADMIN" || user.id === course.instructorId);
  if (!course.published && !owner) notFound();
  const enrolled =
    owner ||
    (user
      ? Boolean(
          await prisma.enrollment.findUnique({
            where: { userId_courseId: { userId: user.id, courseId: course.id } },
            select: { id: true },
          })
        )
      : false);

  const visible = course.resources.filter((r) => enrolled || r.isPublic);
  const lockedCount = course.resources.length - visible.length;
  const lessonTitles = new Map(course.modules.flatMap((m) => m.lessons.map((l) => [l.id, l.title] as const)));
  const groups = RESOURCE_KINDS.map((k) => ({ kind: k, items: visible.filter((r) => r.kind === k) })).filter(
    (g) => g.items.length > 0
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 w-full flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/courses/${course.slug}`}
          className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:text-primary-container"
        >
          <Icon name="arrow_back" className="text-[18px]" />
          <span>Back to the course</span>
        </Link>
        {enrolled && (
          <Link href={`/learn/${course.slug}`} className="font-label text-label-lg text-primary hover:underline">
            Go to lessons
          </Link>
        )}
      </div>

      <header className="flex flex-col gap-2">
        <span className="font-label text-label-md text-on-surface-variant">Course resources</span>
        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
          {course.launch?.resourcePageTitle || course.title}
        </h1>
        {course.launch?.resourcePageIntro && (
          <p className="font-body text-body-lg text-on-surface-variant whitespace-pre-line text-pretty">
            {course.launch.resourcePageIntro}
          </p>
        )}
      </header>

      {groups.length === 0 && (
        <p className="font-body text-body-md text-on-surface-variant">
          {lockedCount > 0 ? "" : "No resources have been added to this course yet."}
        </p>
      )}

      {groups.map((g) => (
        <section key={g.kind} className="flex flex-col gap-3">
          <h2 className="inline-flex items-center gap-2 font-headline text-headline-sm text-on-surface">
            <Icon name={RESOURCE_KIND_ICONS[g.kind]} className="text-[22px] text-primary" />
            {RESOURCE_KIND_LABELS[g.kind]}
          </h2>
          <ul className="flex flex-col gap-3">
            {g.items.map((r) => (
              <li key={r.id} className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-title text-title-md text-on-surface">{r.title}</h3>
                  {r.isPublic && !enrolled && (
                    <span className="px-2 py-0.5 rounded-full border border-outline-variant font-label text-[11px] text-primary">
                      Free sample
                    </span>
                  )}
                </div>
                {r.lessonId && lessonTitles.get(r.lessonId) && (
                  <span className="font-body text-body-sm text-on-surface-variant">For lesson: {lessonTitles.get(r.lessonId)}</span>
                )}
                {r.body && <p className="font-body text-body-md text-on-surface-variant whitespace-pre-line">{r.body}</p>}
                <div className="flex flex-wrap gap-2">
                  {r.file && (
                    <a
                      href={`/api/files/${r.file.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-container"
                    >
                      <Icon name="download" className="text-[18px]" />
                      {r.file.fileName} ({formatBytes(r.file.sizeBytes)})
                    </a>
                  )}
                  {r.url && isSafeLink(r.url) && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant text-primary font-label text-label-md hover:border-primary break-all"
                    >
                      <Icon name="open_in_new" className="text-[18px]" />
                      Open link
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {lockedCount > 0 && (
        <section className="bg-surface-container-low border border-outline-variant rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Icon name="lock" className="text-[22px] text-primary shrink-0 mt-0.5" />
            <p className="font-body text-body-md text-on-surface">
              {lockedCount} more {lockedCount === 1 ? "resource is" : "resources are"} available to learners who join this course.
            </p>
          </div>
          <Link
            href={user ? `/courses/${course.slug}` : "/signin"}
            className="shrink-0 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg text-center"
          >
            {user ? "Get the course" : "Sign in"}
          </Link>
        </section>
      )}
    </div>
  );
}
