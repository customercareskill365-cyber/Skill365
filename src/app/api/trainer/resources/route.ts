import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadManagedCourse } from "@/lib/uploads";
import { checkResourceLinks, resourceSchema } from "@/lib/course-launch-server";

export const dynamic = "force-dynamic";

/** Add a resource (notes, sources, document, template or link) to a course. */
export async function POST(req: NextRequest) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const body = await req.json().catch(() => ({}));
  const courseId = typeof body?.courseId === "string" ? body.courseId : "";
  const { error } = await loadManagedCourse(auth.user, courseId);
  if (error) return NextResponse.json({ error: error.message }, { status: error.status });

  const parsed = resourceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid resource" }, { status: 400 });
  }
  const d = parsed.data;
  const linkError = await checkResourceLinks(courseId, d.fileId, d.lessonId);
  if (linkError) return NextResponse.json({ error: linkError }, { status: 400 });

  const count = await prisma.courseResource.count({ where: { courseId } });
  const resource = await prisma.courseResource.create({
    data: {
      courseId,
      kind: d.kind,
      title: d.title,
      body: d.body,
      url: d.url || null,
      fileId: d.fileId || null,
      lessonId: d.lessonId || null,
      isPublic: d.isPublic,
      sortOrder: d.sortOrder ?? count + 1,
      createdById: auth.user.id,
      createdByName: auth.user.name,
    },
  });
  return NextResponse.json({ resource }, { status: 201 });
}
