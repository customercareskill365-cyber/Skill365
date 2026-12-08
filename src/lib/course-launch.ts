import { z } from "zod";

/** Shared (browser + server) settings for the course launch editor. */

export type UploadKind = "IMAGE" | "VIDEO" | "DOCUMENT";

/** Size limits. Full course videos belong on YouTube (Unlisted), not here. */
export const UPLOAD_LIMITS: Record<UploadKind, number> = {
  IMAGE: 5 * 1024 * 1024,
  VIDEO: 50 * 1024 * 1024,
  DOCUMENT: 20 * 1024 * 1024,
};

export const RESOURCE_KINDS = ["NOTES", "EXTRA_NOTES", "SOURCE", "DOCUMENT", "TEMPLATE", "LINK"] as const;
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

export const RESOURCE_KIND_LABELS: Record<ResourceKind, string> = {
  NOTES: "Notes",
  EXTRA_NOTES: "Extra notes",
  SOURCE: "Sources",
  DOCUMENT: "Documents",
  TEMPLATE: "Templates",
  LINK: "Links",
};

export const RESOURCE_KIND_ICONS: Record<ResourceKind, string> = {
  NOTES: "description",
  EXTRA_NOTES: "note_stack",
  SOURCE: "menu_book",
  DOCUMENT: "folder_open",
  TEMPLATE: "dashboard_customize",
  LINK: "link",
};

export const PURPOSE_LABELS: Record<string, string> = {
  THUMBNAIL: "Thumbnail picture",
  THUMBNAIL_VIDEO: "Thumbnail video",
  PREVIEW_VIDEO: "Preview video",
  LESSON_VIDEO: "Lesson video",
  RESOURCE: "Resource file",
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const httpUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === "" || /^https?:\/\//i.test(v) || v.startsWith("/"), "Links must start with https://");

export const templateDataSchema = z.object({
  subtitle: z.string().trim().max(300).optional(),
  description: z.string().trim().max(5000).optional(),
  category: z.string().trim().max(80).optional(),
  level: z.string().trim().max(40).optional(),
  priceCents: z.number().int().min(0).max(100_000_000).optional(),
  durationLabel: z.string().trim().max(40).optional(),
  imageUrl: z.string().trim().max(1000).optional(),
  outcomes: z.array(z.string().trim().max(300)).max(20).optional(),
  resourcePageTitle: z.string().trim().max(150).optional(),
  resourcePageIntro: z.string().trim().max(3000).optional(),
  modules: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        lessons: z
          .array(
            z.object({
              title: z.string().trim().min(1).max(200),
              duration: z.string().trim().max(20).optional(),
              isFree: z.boolean().optional(),
              contentMd: z.string().max(20000).optional(),
            })
          )
          .max(100),
      })
    )
    .max(50),
  resources: z
    .array(
      z.object({
        kind: z.enum(RESOURCE_KINDS),
        title: z.string().trim().min(1).max(200),
        body: z.string().max(20000).optional(),
        url: httpUrl.optional(),
        isPublic: z.boolean().optional(),
      })
    )
    .max(100)
    .optional(),
});
export type CourseTemplateData = z.infer<typeof templateDataSchema>;

export interface BuiltInTemplate {
  id: string;
  name: string;
  description: string;
  data: CourseTemplateData;
}

/** Ready-made starting points. Saved templates from the editor appear next to these. */
export const BUILT_IN_TEMPLATES: BuiltInTemplate[] = [
  {
    id: "builtin-blank",
    name: "Blank course",
    description: "One module and one lesson. Build everything yourself.",
    data: {
      level: "All Levels",
      durationLabel: "1 hr",
      modules: [{ title: "Module 1: Getting started", lessons: [{ title: "1.1 Welcome", duration: "05:00", isFree: true }] }],
    },
  },
  {
    id: "builtin-mini",
    name: "Mini course",
    description: "3 short lessons with notes and a worksheet. Good for a ₹199–₹499 starter course.",
    data: {
      level: "Beginner",
      priceCents: 29900,
      durationLabel: "1 hr",
      outcomes: ["Understand the core idea in under an hour", "Finish a hands-on exercise", "Know the next step to go deeper"],
      modules: [
        {
          title: "Module 1: The essentials",
          lessons: [
            { title: "1.1 Welcome and what you'll build", duration: "05:00", isFree: true },
            { title: "1.2 The core idea, step by step", duration: "20:00" },
            { title: "1.3 Hands-on exercise", duration: "25:00" },
          ],
        },
      ],
      resources: [
        { kind: "NOTES", title: "Lesson notes", body: "Write the key points of each lesson here." },
        { kind: "TEMPLATE", title: "Exercise worksheet", body: "Upload the worksheet or paste a Google Drive / Canva link." },
      ],
    },
  },
  {
    id: "builtin-masterclass",
    name: "Masterclass",
    description: "4 modules from basics to a final project, with notes, sources and templates.",
    data: {
      level: "All Levels",
      priceCents: 149900,
      durationLabel: "6 hrs",
      outcomes: [
        "Build a solid foundation step by step",
        "Apply it to real work with guided projects",
        "Use ready-made templates to save time",
        "Finish with a project you can show",
      ],
      modules: [
        { title: "Module 1: Foundations", lessons: [{ title: "1.1 Course introduction", duration: "08:00", isFree: true }, { title: "1.2 Key concepts", duration: "20:00" }] },
        { title: "Module 2: Core skills", lessons: [{ title: "2.1 Skill one", duration: "25:00" }, { title: "2.2 Skill two", duration: "25:00" }] },
        { title: "Module 3: Real-world practice", lessons: [{ title: "3.1 Guided project", duration: "40:00" }, { title: "3.2 Common mistakes", duration: "15:00" }] },
        { title: "Module 4: Final project", lessons: [{ title: "4.1 Build your project", duration: "45:00" }, { title: "4.2 Wrap-up and next steps", duration: "10:00" }] },
      ],
      resourcePageIntro: "Everything you need for this course: notes, extra reading, sources and templates.",
      resources: [
        { kind: "NOTES", title: "Course notes", body: "Summary notes for every module." },
        { kind: "EXTRA_NOTES", title: "Extra notes", body: "Deeper explanations and tips." },
        { kind: "SOURCE", title: "Sources and further reading", body: "List the articles, books and tools used in the course." },
        { kind: "TEMPLATE", title: "Project template", body: "Upload the template file or paste a link." },
      ],
    },
  },
  {
    id: "builtin-bootcamp",
    name: "4-week bootcamp",
    description: "One module per week with a weekly assignment.",
    data: {
      level: "Intermediate",
      priceCents: 299900,
      durationLabel: "4 weeks",
      outcomes: ["Follow a clear weekly plan", "Complete 4 practical assignments", "Get job-ready skills you can show"],
      modules: [1, 2, 3, 4].map((w) => ({
        title: `Week ${w}`,
        lessons: [
          { title: `${w}.1 Week ${w} lesson`, duration: "30:00", isFree: w === 1 },
          { title: `${w}.2 Week ${w} assignment`, duration: "20:00" },
        ],
      })),
      resources: [{ kind: "DOCUMENT", title: "Weekly assignment sheets", body: "Upload one document per week." }],
    },
  },
];
