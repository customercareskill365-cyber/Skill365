import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Serve an uploaded picture. Ids are random and files never change, so cache forever. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const asset = await prisma.mediaAsset.findUnique({
    where: { id },
    select: { data: true, mimeType: true },
  });
  if (!asset) {
    return new NextResponse("Not found", { status: 404 });
  }
  return new NextResponse(new Uint8Array(asset.data), {
    headers: {
      "Content-Type": asset.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
