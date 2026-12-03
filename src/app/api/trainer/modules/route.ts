import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const moduleSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().trim().min(3),
  durationLabel: z.string().trim().default("1 lesson · 30m"),
  icon: z.string().trim().default("folder_open"),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = moduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid module data" }, { status: 400 });
  }

  const course = await prisma.course.findUnique({
    where: { id: parsed.data.courseId },
    include: { modules: true },
  });
  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }
  if (auth.user.role !== UserRole.ADMIN && course.instructorId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const created = await prisma.module.create({
    data: {
      courseId: course.id,
      title: parsed.data.title,
      durationLabel: parsed.data.durationLabel,
      icon: parsed.data.icon,
      sortOrder: course.modules.length + 1,
    },
    include: { lessons: true },
  });

  return NextResponse.json({ module: created }, { status: 201 });
}
