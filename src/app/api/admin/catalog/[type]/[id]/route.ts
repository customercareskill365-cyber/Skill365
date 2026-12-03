import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";

const patchSchema = z.object({
  priceCents: z.number().int().min(0).optional(),
  teamPriceCents: z.number().int().min(0).optional(),
  published: z.boolean().optional(),
  title: z.string().trim().min(2).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ type: string; id: string }> }
) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { type, id } = await context.params;
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  if (type === "course") {
    const updated = await prisma.course.update({
      where: { id },
      data: {
        ...(parsed.data.priceCents !== undefined ? { priceCents: parsed.data.priceCents } : {}),
        ...(parsed.data.published !== undefined ? { published: parsed.data.published } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      },
    });
    return NextResponse.json({ item: updated });
  }

  if (type === "product") {
    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(parsed.data.priceCents !== undefined ? { priceCents: parsed.data.priceCents } : {}),
        ...(parsed.data.teamPriceCents !== undefined
          ? { teamPriceCents: parsed.data.teamPriceCents }
          : {}),
        ...(parsed.data.published !== undefined ? { published: parsed.data.published } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      },
    });
    return NextResponse.json({ item: updated });
  }

  if (type === "webinar") {
    const updated = await prisma.webinar.update({
      where: { id },
      data: {
        ...(parsed.data.priceCents !== undefined ? { priceCents: parsed.data.priceCents } : {}),
        ...(parsed.data.published !== undefined ? { published: parsed.data.published } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      },
    });
    return NextResponse.json({ item: updated });
  }

  return NextResponse.json({ error: "Unknown catalog type" }, { status: 400 });
}
