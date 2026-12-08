import type { UploadedFile } from "./uploadFile";

export interface LaunchLesson {
  id: string;
  title: string;
  duration: string;
  videoUrl: string | null;
  contentMd: string;
  isFree: boolean;
  sortOrder: number;
}

export interface LaunchModule {
  id: string;
  title: string;
  sortOrder: number;
  lessons: LaunchLesson[];
}

export interface LaunchResource {
  id: string;
  kind: string;
  title: string;
  body: string;
  url: string | null;
  fileId: string | null;
  lessonId: string | null;
  isPublic: boolean;
  sortOrder: number;
  createdByName: string;
  createdAt: string;
  file: UploadedFile | null;
}

export interface LaunchCourse {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: string;
  priceCents: number;
  durationLabel: string;
  lessonCountLabel: string;
  updatedLabel: string;
  imageUrl: string;
  outcomesJson: string;
  published: boolean;
  featured: boolean;
  instructor: { id: string; name: string; email: string };
  modules: LaunchModule[];
  launch: {
    thumbnailVideoUrl: string | null;
    previewVideoUrl: string | null;
    resourcePageTitle: string | null;
    resourcePageIntro: string | null;
    templateName: string | null;
  } | null;
  resources: LaunchResource[];
  files: UploadedFile[];
  _count: { enrollments: number };
}

export interface Viewer {
  id: string;
  role: "LEARNER" | "TRAINER" | "ADMIN";
}
