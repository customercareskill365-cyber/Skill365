import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const answerSchema = z.object({
  answer: z.string().trim().min(1, "Answer cannot be empty"),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  try {
    const existing = await prisma.question.findUnique({
      where: { id },
      include: {
        lesson: {
          select: {
            module: { select: { course: { select: { instructorId: true } } } },
          },
        },
        webinar: { select: { hostId: true } },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }

    const isOwner =
      existing.lesson?.module.course.instructorId === auth.user.id ||
      existing.webinar?.hostId === auth.user.id;
    if (auth.user.role !== UserRole.ADMIN && !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = answerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid answer" },
        { status: 400 }
      );
    }

    const updated = await prisma.question.update({
      where: { id },
      data: {
        answer: parsed.data.answer,
        responderId: auth.user.id,
        answeredAt: new Date(),
      },
      include: {
        author: { select: { id: true, name: true, role: true } },
        responder: { select: { id: true, name: true, title: true } },
      },
    });

    return NextResponse.json({ question: updated });
  } catch (err) {
    console.error("Answer question error:", err);
    return NextResponse.json({ error: "Unable to answer question" }, { status: 500 });
  }
}
