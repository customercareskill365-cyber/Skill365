import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { removeCourseFilesFromDisk } from "@/lib/uploads";

const patchSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").optional(),
  subtitle: z.string().trim().min(2, "Subtitle must be at least 2 characters").optional(),
  description: z.string().trim().min(2, "Description must be at least 2 characters").optional(),
  priceCents: z.number().int().min(0).optional(),
  teamPriceCents: z.number().int().min(0).nullable().optional(),
  compareAtCents: z.number().int().min(0).nullable().optional(),
  published: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ type: string; id: string }> }
) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { type, id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  const { title, subtitle, description, priceCents, teamPriceCents, compareAtCents, published } =
    parsed.data;

  if (type === "course") {
    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }
    const updated = await prisma.course.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(subtitle !== undefined ? { subtitle } : {}),
        ...(description !== undefined
          ? { description }
          : subtitle !== undefined
          ? { description: subtitle }
          : {}),
        ...(priceCents !== undefined ? { priceCents } : {}),
        ...(published !== undefined ? { published } : {}),
      },
    });
    return NextResponse.json({ item: updated });
  }

  if (type === "product") {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(subtitle !== undefined ? { subtitle } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(priceCents !== undefined ? { priceCents } : {}),
        ...(teamPriceCents !== undefined ? { teamPriceCents } : {}),
        ...(compareAtCents !== undefined ? { compareAtCents } : {}),
        ...(published !== undefined ? { published } : {}),
      },
    });
    return NextResponse.json({ item: updated });
  }

  if (type === "webinar") {
    const existing = await prisma.webinar.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Webinar not found" }, { status: 404 });
    }
    const nextDesc = description ?? subtitle;
    const updated = await prisma.webinar.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(nextDesc !== undefined ? { description: nextDesc } : {}),
        ...(priceCents !== undefined ? { priceCents } : {}),
        ...(published !== undefined ? { published } : {}),
      },
    });
    return NextResponse.json({ item: updated });
  }

  return NextResponse.json({ error: "Unknown catalog type" }, { status: 400 });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ type: string; id: string }> }
) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const { type, id } = await context.params;

  if (type === "course") {
    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }
    await removeCourseFilesFromDisk(id);
  await prisma.course.delete({ where: { id } });
    return NextResponse.json({ ok: true, deletedId: id, type: "course" });
  }

  if (type === "product") {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true, deletedId: id, type: "product" });
  }

  if (type === "webinar") {
    const existing = await prisma.webinar.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Webinar not found" }, { status: 404 });
    }
    await prisma.webinar.delete({ where: { id } });
    return NextResponse.json({ ok: true, deletedId: id, type: "webinar" });
  }

  return NextResponse.json({ error: "Unknown catalog type" }, { status: 400 });
}
