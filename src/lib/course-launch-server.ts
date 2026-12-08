import "server-only";
import { z } from "zod";
import { prisma } from "./prisma";
import { slugify } from "./format";
import { fileSelect, fileUrl } from "./uploads";
import {
  BUILT_IN_TEMPLATES,
  templateDataSchema,
  RESOURCE_KINDS,
  type CourseTemplateData,
} from "./course-launch";
import type { SessionUser } from "./auth";

/** A link the editor may store: a site path ("/…") or an http(s) address. Never javascript: etc. */
export const safeLink = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//i.test(v), "Links must start with https:// or /");

export async function uniqueCourseSlug(title: string): Promise<string> {
  const base = slugify(title) || `course-${Date.now()}`;
  const existing = await prisma.course.findUnique({ where: { slug: base } });
  return existing ? `${base}-${Date.now().toString().slice(-5)}` : base;
}

/** Everything the launch editor shows for one course. */
export async function loadLaunchData(courseId: string) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      instructor: { select: { id: true, name: true, email: true } },
      modules: { orderBy: { sortOrder: "asc" }, include: { lessons: { orderBy: { sortOrder: "asc" } } } },
      launch: true,
      resources: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: { file: { select: fileSelect } },
      },
      files: { select: fileSelect, orderBy: { createdAt: "desc" } },
      _count: { select: { enrollments: true } },
    },
  });
  if (!course) return null;
  return {
    ...course,
    files: course.files.map((f) => ({ ...f, url: fileUrl(f.id) })),
    resources: course.resources.map((r) => ({
      ...r,
      file: r.file ? { ...r.file, url: fileUrl(r.file.id) } : null,
    })),
  };
}

export async function findTemplateData(templateId: string): Promise<{ name: string; data: CourseTemplateData } | null> {
  const builtIn = BUILT_IN_TEMPLATES.find((t) => t.id === templateId);
  if (builtIn) return { name: builtIn.name, data: builtIn.data };
  const saved = await prisma.courseTemplate.findUnique({ where: { id: templateId } });
  if (!saved) return null;
  try {
    const parsed = templateDataSchema.safeParse(JSON.parse(saved.dataJson));
    return parsed.success ? { name: saved.name, data: parsed.data } : null;
  } catch {
    return null;
  }
}

/** Turn an existing course into template data (outline, price, outcomes, text resources). */
export async function courseToTemplateData(courseId: string): Promise<CourseTemplateData | null> {
  const data = await loadLaunchData(courseId);
  if (!data) return null;
  let outcomes: string[] = [];
  try {
    outcomes = JSON.parse(data.outcomesJson);
  } catch {}
  return {
    subtitle: data.subtitle,
    description: data.description,
    category: data.category,
    level: data.level,
    priceCents: data.priceCents,
    durationLabel: data.durationLabel,
    // Uploaded pictures belong to the old course, so only keep built-in/external pictures.
    imageUrl: data.imageUrl.startsWith("/api/files/") ? undefined : data.imageUrl,
    outcomes,
    resourcePageTitle: data.launch?.resourcePageTitle ?? undefined,
    resourcePageIntro: data.launch?.resourcePageIntro ?? undefined,
    modules: data.modules.map((m) => ({
      title: m.title,
      lessons: m.lessons.map((l) => ({ title: l.title, duration: l.duration, isFree: l.isFree, contentMd: l.contentMd })),
    })),
    resources: data.resources
      .filter((r) => !r.fileId)
      .map((r) => ({ kind: r.kind as never, title: r.title, body: r.body, url: r.url ?? undefined, isPublic: r.isPublic })),
  };
}

function lessonCountLabel(count: number, duration: string) {
  return `${count} ${count === 1 ? "lesson" : "lessons"} · ${duration}`;
}

/** Create a new (draft) course for this user from template data. */
export async function createCourseFromTemplate(
  user: SessionUser,
  title: string,
  templateName: string,
  data: CourseTemplateData
) {
  const slug = await uniqueCourseSlug(title);
  const durationLabel = data.durationLabel || "1 hr";
  const modules = data.modules.length > 0 ? data.modules : BUILT_IN_TEMPLATES[0].data.modules;
  const totalLessons = modules.reduce((n, m) => n + m.lessons.length, 0);
  const subtitle = data.subtitle || `A practical course on ${title}.`;

  return prisma.course.create({
    data: {
      slug,
      title,
      subtitle,
      description: data.description || subtitle,
      category: data.category || "General",
      level: data.level || "All Levels",
      priceCents: data.priceCents ?? 0,
      durationLabel,
      lessonCountLabel: lessonCountLabel(totalLessons, durationLabel),
      imageUrl: data.imageUrl || "/images/course-ai-workflow.jpg",
      outcomesJson: JSON.stringify(data.outcomes ?? []),
      published: false, // new courses start as drafts until "Launch" is pressed
      featured: false,
      instructorId: user.id,
      modules: {
        create: modules.map((m, mi) => ({
          title: m.title,
          icon: "folder_open",
          durationLabel: `${m.lessons.length} ${m.lessons.length === 1 ? "lesson" : "lessons"}`,
          sortOrder: mi + 1,
          lessons: {
            create: m.lessons.map((l, li) => ({
              title: l.title,
              duration: l.duration || "10:00",
              isFree: Boolean(l.isFree),
              sortOrder: li + 1,
              videoUrl: "",
              contentMd: l.contentMd?.trim() || `### ${l.title}\n\nAdd the lesson notes here.`,
              takeaways: "",
              resourceName: `lesson-${mi + 1}-${li + 1}-notes.md`,
            })),
          },
        })),
      },
      launch: {
        create: {
          templateName,
          resourcePageTitle: data.resourcePageTitle || null,
          resourcePageIntro: data.resourcePageIntro || null,
          updatedById: user.id,
        },
      },
      resources: {
        create: (data.resources ?? []).map((r, i) => ({
          kind: r.kind,
          title: r.title,
          body: r.body ?? "",
          url: r.url || null,
          isPublic: Boolean(r.isPublic),
          sortOrder: i + 1,
          createdById: user.id,
          createdByName: user.name,
        })),
      },
    },
  });
}

export const resourceSchema = z.object({
  kind: z.enum(RESOURCE_KINDS),
  title: z.string().trim().min(1, "Give the resource a title").max(200),
  body: z.string().max(20000).default(""),
  url: safeLink.optional(),
  fileId: z.string().optional().nullable(),
  lessonId: z.string().optional().nullable(),
  isPublic: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(10000).optional(),
});

/** Check that a file / lesson picked for a resource belongs to the same course. */
export async function checkResourceLinks(
  courseId: string,
  fileId: string | null | undefined,
  lessonId: string | null | undefined
): Promise<string | null> {
  if (fileId) {
    const f = await prisma.courseFile.findUnique({ where: { id: fileId }, select: { courseId: true } });
    if (!f || f.courseId !== courseId) return "That file isn't part of this course";
  }
  if (lessonId) {
    const l = await prisma.lesson.findUnique({ where: { id: lessonId }, select: { module: { select: { courseId: true } } } });
    if (!l || l.module.courseId !== courseId) return "That lesson isn't part of this course";
  }
  return null;
}
