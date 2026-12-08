import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { filePathFor, fileUrl, storedFileSize } from "@/lib/uploads";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Who may open a file that isn't public: Admins, the course's trainer and enrolled learners. */
async function canOpen(file: { id: string; courseId: string | null; isPublic: boolean }): Promise<boolean> {
  if (file.isPublic) return true;
  const url = fileUrl(file.id);
  // A free preview lesson's video, or a resource marked "visible to everyone".
  const [freeLesson, publicResource] = await Promise.all([
    prisma.lesson.findFirst({ where: { videoUrl: url, isFree: true }, select: { id: true } }),
    prisma.courseResource.findFirst({ where: { fileId: file.id, isPublic: true }, select: { id: true } }),
  ]);
  if (freeLesson || publicResource) return true;

  const user = await getSessionUser();
  if (!user) return false;
  if (user.role === UserRole.ADMIN) return true;
  if (!file.courseId) return false;
  const course = await prisma.course.findUnique({ where: { id: file.courseId }, select: { instructorId: true } });
  if (course?.instructorId === user.id) return true;
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: file.courseId } },
    select: { id: true },
  });
  return Boolean(enrollment);
}

/** Serve an uploaded course file. Videos support seeking (HTTP range requests). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = await prisma.courseFile.findUnique({ where: { id } });
  if (!file) return new NextResponse("Not found", { status: 404 });
  if (!(await canOpen(file))) {
    return new NextResponse("Please sign in with an account that has this course.", { status: 403 });
  }

  const size = await storedFileSize(file.storageKey);
  if (size === null) return new NextResponse("File missing", { status: 404 });

  const inline = file.kind === "IMAGE" || file.kind === "VIDEO" || file.mimeType === "application/pdf";
  const safeName = file.fileName.replace(/[^\w.\- ]+/g, "_");
  const headers: Record<string, string> = {
    "Content-Type": file.mimeType,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox",
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safeName}"`,
    "Cache-Control": file.isPublic ? "public, max-age=31536000, immutable" : "private, max-age=3600",
  };

  const path = filePathFor(file.storageKey);
  const range = req.headers.get("range");
  const match = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (match && (match[1] || match[2])) {
    let start = match[1] ? Number(match[1]) : size - Number(match[2]);
    let end = match[1] && match[2] ? Number(match[2]) : size - 1;
    start = Math.max(0, start);
    end = Math.min(end, size - 1);
    if (start > end || start >= size) {
      return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    const stream = Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream;
    return new NextResponse(stream, {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }

  const stream = Readable.toWeb(createReadStream(path)) as ReadableStream;
  return new NextResponse(stream, { headers: { ...headers, "Content-Length": String(size) } });
}
