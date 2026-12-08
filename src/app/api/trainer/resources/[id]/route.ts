import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadManagedCourse } from "@/lib/uploads";
import { checkResourceLinks, resourceSchema } from "@/lib/course-launch-server";

export const dynamic = "force-dynamic";

async function loadOwned(id: string) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return { error: auth.error, resource: null };
  const resource = await prisma.courseResource.findUnique({ where: { id } });
  if (!resource) return { error: NextResponse.json({ error: "Resource not found" }, { status: 404 }), resource: null };
  const { error } = await loadManagedCourse(auth.user, resource.courseId);
  if (error) return { error: NextResponse.json({ error: error.message }, { status: error.status }), resource: null };
  return { error: null, resource };
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const { error, resource } = await loadOwned(id);
  if (error || !resource) return error;

  const parsed = resourceSchema.partial().safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid resource" }, { status: 400 });
  }
  const d = parsed.data;
  const linkError = await checkResourceLinks(resource.courseId, d.fileId, d.lessonId);
  if (linkError) return NextResponse.json({ error: linkError }, { status: 400 });

  const updated = await prisma.courseResource.update({
    where: { id },
    data: {
      kind: d.kind,
      title: d.title,
      body: d.body,
      url: d.url !== undefined ? d.url || null : undefined,
      fileId: d.fileId !== undefined ? d.fileId || null : undefined,
      lessonId: d.lessonId !== undefined ? d.lessonId || null : undefined,
      isPublic: d.isPublic,
      sortOrder: d.sortOrder,
    },
  });
  return NextResponse.json({ resource: updated });
}

/** Remove a resource. An attached file stays under "Uploads" until it is deleted there. */
export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const { error, resource } = await loadOwned(id);
  if (error || !resource) return error;
  await prisma.courseResource.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
