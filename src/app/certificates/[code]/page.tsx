import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CertificateActions } from "@/components/certificates/CertificateActions";

export const dynamic = "force-dynamic";

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  const enrollment = await prisma.enrollment.findUnique({
    where: { certificateCode: code },
    include: {
      user: { select: { name: true, email: true } },
      course: {
        include: {
          instructor: { select: { name: true, title: true } },
        },
      },
    },
  });

  if (!enrollment || !enrollment.certificateCode) {
    notFound();
  }

  const issuedDate = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(enrollment.completedAt || enrollment.updatedAt);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-8 w-full">
      <div className="no-print flex items-center justify-between flex-wrap gap-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:text-primary-container"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          Back to Learning Workspace
        </Link>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-md">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            verified
          </span>
          Verified Credential
        </span>
      </div>

      {/* Printable Certificate Canvas */}
      <article className="bg-surface-container-lowest border-2 border-primary rounded-xl p-8 sm:p-14 shadow-md flex flex-col gap-10 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-outline-variant">
          <div className="inline-flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded bg-primary text-on-primary">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                school
              </span>
            </span>
            <div>
              <p className="font-headline text-headline-sm text-on-surface">Skill 365</p>
              <p className="font-body text-body-sm text-on-surface-variant">
                Certificate of Completion
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="font-label text-label-sm text-on-surface-variant uppercase">
              Credential ID
            </p>
            <p className="font-mono text-mono-md font-semibold text-primary">
              {enrollment.certificateCode}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 py-4">
          <span className="font-label text-label-lg text-primary uppercase tracking-wider">
            This certifies that
          </span>
          <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-on-surface">
            {enrollment.user.name}
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant max-w-2xl">
            has successfully completed all curriculum modules and assessments for
          </p>
          <h2 className="font-headline text-headline-md sm:text-headline-lg text-primary">
            {enrollment.course.title}
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            {enrollment.course.category} · {enrollment.course.lessonCountLabel}
          </p>
        </div>

        <div className="pt-8 border-t border-outline-variant grid grid-cols-1 sm:grid-cols-3 gap-6 items-end">
          <div>
            <p className="font-headline text-headline-sm text-on-surface">
              {enrollment.course.instructor.name}
            </p>
            <p className="font-body text-body-sm text-on-surface-variant">
              {enrollment.course.instructor.title || "Lead Instructor, Skill 365"}
            </p>
          </div>

          <div>
            <p className="font-label text-label-sm text-on-surface-variant uppercase">
              Issued Date
            </p>
            <p className="font-title text-title-md text-on-surface">{issuedDate}</p>
          </div>

          <div className="sm:text-right flex sm:justify-end">
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant">
              <span className="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">
                workspace_premium
              </span>
              <div className="text-left">
                <p className="font-label text-label-md text-on-surface">Skill 365 Verified</p>
                <p className="font-mono text-[11px] text-primary">100% Curriculum Complete</p>
              </div>
            </div>
          </div>
        </div>
      </article>

      <CertificateActions code={enrollment.certificateCode} />
    </div>
  );
}
