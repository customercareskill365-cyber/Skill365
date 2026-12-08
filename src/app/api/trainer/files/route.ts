import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  PURPOSE_RULES,
  UPLOAD_PURPOSES,
  UploadError,
  fileSelect,
  fileUrl,
  loadManagedCourse,
  removeStoredFile,
  saveUploadStream,
  type UploadPurpose,
} from "@/lib/uploads";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";


/**
 * Upload one file for a course. The file is sent as the raw request body
 * (not a form) so big videos stream to disk instead of filling memory.
 * Query: ?courseId=…&purpose=THUMBNAIL|THUMBNAIL_VIDEO|PREVIEW_VIDEO|LESSON_VIDEO|RESOURCE&name=file.mp4
 */
export async function POST(req: NextRequest) {
  const auth = await requireRole([UserRole.TRAINER, UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const params = req.nextUrl.searchParams;
  const courseId = params.get("courseId") || "";
  const purpose = (params.get("purpose") || "") as UploadPurpose;
  const fileName = (params.get("name") || "upload").replace(/[\\/\r\n"]/g, "_").slice(0, 200);

  if (!UPLOAD_PURPOSES.includes(purpose)) {
    return NextResponse.json({ error: "Unknown upload type" }, { status: 400 });
  }
  const { error } = await loadManagedCourse(auth.user, courseId);
  if (error) return NextResponse.json({ error: error.message }, { status: error.status });
  if (!req.body) return NextResponse.json({ error: "Please choose a file to upload" }, { status: 400 });

  const rules = PURPOSE_RULES[purpose];
  let saved;
  try {
    saved = await saveUploadStream(req.body, fileName, rules.kinds);
  } catch (err) {
    if (err instanceof UploadError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error("Upload failed:", err);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }

  try {
    const file = await prisma.courseFile.create({
      data: {
        courseId,
        kind: saved.kind,
        purpose,
        fileName,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
        storageKey: saved.storageKey,
        isPublic: rules.isPublic,
        uploadedById: auth.user.id,
        uploadedByName: auth.user.name,
        uploadedByEmail: auth.user.email,
      },
      select: fileSelect,
    });
    return NextResponse.json({ file: { ...file, url: fileUrl(file.id) } }, { status: 201 });
  } catch (err) {
    await removeStoredFile(saved.storageKey);
    console.error("Upload record failed:", err);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}
