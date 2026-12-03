import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

const createQuestionSchema = z.object({
  body: z.string().trim().min(5, "Please write at least 5 characters for your question"),
  lessonId: z.string().optional(),
  webinarId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const lessonId = req.nextUrl.searchParams.get("lessonId");
  const webinarId = req.nextUrl.searchParams.get("webinarId");

  const where = lessonId ? { lessonId } : webinarId ? { webinarId } : {};
  const questions = await prisma.question.findMany({
    where,
    include: {
      author: { select: { id: true, name: true, role: true } },
      responder: { select: { id: true, name: true, title: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ questions });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  try {
    const json = await req.json();
    const parsed = createQuestionSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid question" },
        { status: 400 }
      );
    }

    if (!parsed.data.lessonId && !parsed.data.webinarId) {
      return NextResponse.json(
        { error: "Either lessonId or webinarId is required" },
        { status: 400 }
      );
    }

    const question = await prisma.question.create({
      data: {
        authorId: auth.user.id,
        lessonId: parsed.data.lessonId || null,
        webinarId: parsed.data.webinarId || null,
        body: parsed.data.body,
      },
      include: {
        author: { select: { id: true, name: true, role: true } },
        responder: { select: { id: true, name: true, title: true } },
      },
    });

    return NextResponse.json({ question }, { status: 201 });
  } catch (err) {
    console.error("Create question error:", err);
    return NextResponse.json({ error: "Unable to post question" }, { status: 500 });
  }
}
