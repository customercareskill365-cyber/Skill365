import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, requireUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const lessonId = req.nextUrl.searchParams.get("lessonId");

  // Support lesson starter kit downloads cleanly
  if (lessonId) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: { include: { course: true } } },
    });
    if (!lesson) {
      return NextResponse.json({ error: "Lesson resource not found" }, { status: 404 });
    }
    if (!lesson.isFree) {
      const user = await getSessionUser();
      if (!user) {
        return NextResponse.json({ error: "Please sign in to download this resource." }, { status: 401 });
      }
      const course = lesson.module.course;
      const canAccess =
        user.role === "ADMIN" ||
        user.id === course.instructorId ||
        Boolean(
          await prisma.enrollment.findUnique({
            where: { userId_courseId: { userId: user.id, courseId: course.id } },
            select: { id: true },
          })
        );
      if (!canAccess) {
        return NextResponse.json(
          { error: "Enroll in this course to download its resources." },
          { status: 403 }
        );
      }
    }
    const md = `# ${lesson.title}\nCourse: ${lesson.module.course.title}\nModule: ${lesson.module.title}\nDuration: ${lesson.duration}\n\n## Key Takeaways\n${(lesson.takeaways || "")
      .split("\n")
      .map((t) => `- ${t}`)
      .join("\n")}\n\n## Lesson Notes & Worksheet\n${lesson.contentMd}\n`;

    const filename = (lesson.resourceName || `${slug}-resource.md`).replace(/["\\\r\n]/g, "");
    return new NextResponse(md, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  const auth = await requireUser();
  if (auth.error) return auth.error;

  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product) {
    return NextResponse.json({ error: "Digital product not found" }, { status: 404 });
  }

  const access = await prisma.productAccess.findUnique({
    where: { userId_productId: { userId: auth.user.id, productId: product.id } },
  });

  if (!access && auth.user.role === "LEARNER") {
    return NextResponse.json(
      { error: "You need an active license for this product to download files." },
      { status: 403 }
    );
  }

  const prompts = safeJsonParse<
    Array<{ id: string; category: string; title: string; role: string; context: string; task: string[] }>
  >(product.samplePromptsJson, []);
  const modules = safeJsonParse<Array<{ title: string; description: string }>>(
    product.modulesJson,
    []
  );

  let content = `# ${product.title}\n\n**Edition:** ${product.subtitle}\n**License:** ${
    access?.licenseTier || "Admin/Trainer"
  } (${auth.user.email})\n\n## Summary\n${product.description}\n\n`;

  if (modules.length > 0) {
    content += `## Included Modules & Setup Checklist\n\n`;
    modules.forEach((m, idx) => {
      content += `### ${idx + 1}. ${m.title}\n${m.description}\n- [ ] Duplicate workspace into your Notion / Sheets account\n- [ ] Connect primary views and team permissions\n\n`;
    });
  }

  if (prompts.length > 0) {
    content += `## Structured Prompt Library Frameworks\n\n`;
    prompts.forEach((p) => {
      content += `### [${p.id}] ${p.title} (${p.category})\n- **Role:** ${p.role}\n- **Context:** ${p.context}\n- **Task:**\n${p.task
        .map((line) => `  ${line}`)
        .join("\n")}\n\n---\n\n`;
    });
  }

  const filename = product.downloadFileName || `${product.slug}-skill365.md`;
  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
