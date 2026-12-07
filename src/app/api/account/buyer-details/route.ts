import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** The signed-in learner's saved buyer details, used to prefill checkout. */
export async function GET() {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  const profile = await prisma.buyerProfile.findUnique({
    where: { userId: auth.user.id },
    select: {
      fullName: true,
      phone: true,
      city: true,
      state: true,
      background: true,
      ageRange: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ buyerDetails: profile });
}
