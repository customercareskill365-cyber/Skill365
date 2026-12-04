import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MAX_UPLOAD_BYTES, mediaUrl, readImageSize, sniffImageType } from "@/lib/media";

export const dynamic = "force-dynamic";

const listSelect = {
  id: true,
  fileName: true,
  mimeType: true,
  sizeBytes: true,
  width: true,
  height: true,
  alt: true,
  createdAt: true,
} as const;

export async function GET() {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const assets = await prisma.mediaAsset.findMany({
    select: listSelect,
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({
    assets: assets.map((a) => ({ ...a, url: mediaUrl(a.id) })),
  });
}

/** Upload one or more images (multipart field name: "files"). */
export async function POST(req: NextRequest) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Please choose a file to upload" }, { status: 400 });
  }

  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (files.length === 0) {
    return NextResponse.json({ error: "Please choose a file to upload" }, { status: 400 });
  }
  if (files.length > 20) {
    return NextResponse.json({ error: "Upload up to 20 files at a time" }, { status: 400 });
  }

  const created = [];
  for (const file of files) {
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: `"${file.name}" is larger than 5 MB. Please use a smaller picture.` },
        { status: 400 }
      );
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mimeType = sniffImageType(bytes);
    if (!mimeType) {
      return NextResponse.json(
        { error: `"${file.name}" isn't a supported picture. Use PNG, JPG, WebP, GIF or ICO.` },
        { status: 400 }
      );
    }
    const size = readImageSize(bytes, mimeType);
    const asset = await prisma.mediaAsset.create({
      data: {
        fileName: file.name.slice(0, 200) || "upload",
        mimeType,
        sizeBytes: bytes.byteLength,
        width: size?.width ?? null,
        height: size?.height ?? null,
        alt: String(form.get("alt") ?? "").slice(0, 300),
        data: Buffer.from(bytes),
        uploadedById: auth.user.id,
      },
      select: listSelect,
    });
    created.push({ ...asset, url: mediaUrl(asset.id) });
  }

  return NextResponse.json({ assets: created }, { status: 201 });
}
