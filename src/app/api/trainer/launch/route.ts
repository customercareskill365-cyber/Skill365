import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { createCourseFromTemplate, findTemplateData } from "@/lib/course-launch-server";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  title: z.string().trim().min(3, "Course name must be at least 3 characters").max(200),
  templateId: z.string().min(1).default("builtin-blank"),
});

/** Start a new course (as a draft) from a built-in or saved template. */
export async function POST(req: NextRequest) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const parsed = createSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
  }
  const template = await findTemplateData(parsed.data.templateId);
  if (!template) return NextResponse.json({ error: "Template not found" }, { status: 404 });

  try {
    const course = await createCourseFromTemplate(auth.user, parsed.data.title, template.name, template.data);
    return NextResponse.json({ course: { id: course.id, slug: course.slug } }, { status: 201 });
  } catch (err) {
    console.error("Create course from template failed:", err);
    return NextResponse.json({ error: "Unable to create the course" }, { status: 500 });
  }
}
