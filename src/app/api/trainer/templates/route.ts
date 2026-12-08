import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadManagedCourse } from "@/lib/uploads";
import { courseToTemplateData } from "@/lib/course-launch-server";
import { BUILT_IN_TEMPLATES, templateDataSchema } from "@/lib/course-launch";

export const dynamic = "force-dynamic";

/** Built-in templates plus every saved template (shared by all Trainers and Admins). */
export async function GET() {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;
  const saved = await prisma.courseTemplate.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({
    builtIn: BUILT_IN_TEMPLATES,
    saved: saved.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      createdById: t.createdById,
      createdByName: t.createdByName,
      createdAt: t.createdAt,
      data: (() => {
        try {
          return JSON.parse(t.dataJson);
        } catch {
          return null;
        }
      })(),
    })),
  });
}

const createSchema = z.object({
  name: z.string().trim().min(2, "Give the template a name").max(120),
  description: z.string().trim().max(500).default(""),
  /** Save an existing course's outline as a template… */
  fromCourseId: z.string().optional(),
  /** …or upload a template file (.json) downloaded from this editor. */
  data: z.unknown().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const parsed = createSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid template" }, { status: 400 });
  }

  let data;
  if (parsed.data.fromCourseId) {
    const { error } = await loadManagedCourse(auth.user, parsed.data.fromCourseId);
    if (error) return NextResponse.json({ error: error.message }, { status: error.status });
    data = await courseToTemplateData(parsed.data.fromCourseId);
  } else {
    const checked = templateDataSchema.safeParse(parsed.data.data);
    if (!checked.success) {
      return NextResponse.json(
        { error: "This file isn't a Skill 365 course template. Download one from the editor to see the format." },
        { status: 400 }
      );
    }
    data = checked.data;
  }
  if (!data) return NextResponse.json({ error: "Course not found" }, { status: 404 });

  const template = await prisma.courseTemplate.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description,
      dataJson: JSON.stringify(data),
      createdById: auth.user.id,
      createdByName: auth.user.name,
    },
  });
  return NextResponse.json({ template: { id: template.id, name: template.name } }, { status: 201 });
}
