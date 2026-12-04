import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/site-settings";
import { mediaUrl } from "@/lib/media";

const patchSchema = z.object({
  alt: z.string().max(300).optional(),
  fileName: z.string().trim().min(1).max(200).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid details" }, { status: 400 });
  }
  try {
    const asset = await prisma.mediaAsset.update({
      where: { id },
      data: parsed.data,
      select: { id: true, fileName: true, alt: true },
    });
    return NextResponse.json({ asset });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;
  const { id } = await params;

  // Refuse to delete a picture the live site still uses (logo, favicon, page blocks).
  const settings = await getSiteSettings();
  if (JSON.stringify(settings).includes(mediaUrl(id))) {
    return NextResponse.json(
      {
        error:
          "This picture is used on the live site (logo, favicon or a page block). Replace it there first, then delete it.",
      },
      { status: 409 }
    );
  }

  try {
    await prisma.mediaAsset.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
