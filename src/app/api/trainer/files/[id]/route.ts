import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fileUrl, loadManagedCourse, removeStoredFile } from "@/lib/uploads";

export const dynamic = "force-dynamic";

/** Delete an uploaded file. Places that showed it fall back to nothing (or the default picture). */
export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const file = await prisma.courseFile.findUnique({ where: { id } });
  if (!file) return NextResponse.json({ error: "File not found" }, { status: 404 });
  if (file.courseId) {
    const { error } = await loadManagedCourse(auth.user, file.courseId);
    if (error) return NextResponse.json({ error: error.message }, { status: error.status });
  } else if (auth.user.role !== UserRole.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = fileUrl(id);
  await prisma.$transaction([
    prisma.course.updateMany({ where: { imageUrl: url }, data: { imageUrl: "/images/course-ai-workflow.jpg" } }),
    prisma.lesson.updateMany({ where: { videoUrl: url }, data: { videoUrl: "" } }),
    prisma.courseLaunch.updateMany({ where: { thumbnailVideoUrl: url }, data: { thumbnailVideoUrl: null } }),
    prisma.courseLaunch.updateMany({ where: { previewVideoUrl: url }, data: { previewVideoUrl: null } }),
    prisma.courseFile.delete({ where: { id } }),
  ]);
  await removeStoredFile(file.storageKey);
  return NextResponse.json({ ok: true });
}
