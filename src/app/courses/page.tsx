import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";
import { getSiteSettings } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getSiteSettings();
  return {
    title: `All courses — ${branding.siteName}`,
    description: `Recorded courses from ${branding.siteName}, with the project files used in each lesson.`,
  };
}

/** Every published course in one list (also where "Back to courses" links land). */
export default async function CoursesPage() {
  const courses = await prisma.course.findMany({
    where: { published: true },
    include: { instructor: { select: { name: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 w-full flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">Courses</h1>
        <p className="font-body text-body-lg text-on-surface-variant">
          Recorded video lessons with the project files used in each one.
        </p>
      </div>

      {courses.length === 0 ? (
        <p className="p-6 rounded border border-outline-variant bg-surface-container-low font-body text-body-md text-on-surface-variant">
          The first courses are being recorded. Check back soon, or{" "}
          <Link href="/contact" className="text-primary underline underline-offset-2">
            ask us what&rsquo;s coming
          </Link>
          .
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-outline-variant border-y border-outline-variant">
          {courses.map((course) => (
            <li key={course.id}>
              <Link
                href={`/courses/${course.slug}`}
                className="grid grid-cols-1 sm:grid-cols-[200px_1fr_auto] gap-4 py-5 items-center group"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={course.imageUrl}
                  alt=""
                  loading="lazy"
                  className="w-full aspect-video object-cover rounded border border-outline-variant"
                />
                <div className="flex flex-col gap-1">
                  <p className="font-label text-label-md text-on-surface-variant">
                    {course.category} · {course.level} · {course.lessonCountLabel}
                  </p>
                  <h2 className="font-headline text-title-lg text-on-surface group-hover:text-primary">
                    {course.title}
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant line-clamp-2">{course.subtitle}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">Taught by {course.instructor.name}</p>
                </div>
                <p className="font-headline text-title-lg text-on-surface">{formatPrice(course.priceCents)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
