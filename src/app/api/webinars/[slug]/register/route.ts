import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  const { slug } = await context.params;
  const webinar = await prisma.webinar.findUnique({ where: { slug } });
  if (!webinar) {
    return NextResponse.json({ error: "Webinar not found" }, { status: 404 });
  }

  if (webinar.priceCents > 0) {
    return NextResponse.json(
      {
        requiresCheckout: true,
        priceCents: webinar.priceCents,
        message: "This paid live session requires prototype checkout before seat confirmation.",
      },
      { status: 402 }
    );
  }

  const existing = await prisma.webinarRegistration.findUnique({
    where: { userId_webinarId: { userId: auth.user.id, webinarId: webinar.id } },
  });

  if (!existing) {
    await prisma.webinarRegistration.create({
      data: { userId: auth.user.id, webinarId: webinar.id },
    });
    await prisma.webinar.update({
      where: { id: webinar.id },
      data: { seatsBooked: { increment: 1 } },
    });
  }

  return NextResponse.json({
    ok: true,
    registered: true,
    webinarSlug: webinar.slug,
  });
}
