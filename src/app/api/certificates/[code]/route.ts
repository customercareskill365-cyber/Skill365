import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;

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
    return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
  }

  return NextResponse.json({
    certificate: {
      code: enrollment.certificateCode,
      learnerName: enrollment.user.name,
      courseTitle: enrollment.course.title,
      courseSlug: enrollment.course.slug,
      category: enrollment.course.category,
      durationLabel: enrollment.course.lessonCountLabel,
      instructorName: enrollment.course.instructor.name,
      instructorTitle: enrollment.course.instructor.title,
      completedAt: enrollment.completedAt || enrollment.updatedAt,
    },
  });
}
