import type { Metadata } from "next";
import { catalogMetadata } from "@/lib/page-metadata";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { WebinarRoomClient } from "@/components/webinars/WebinarRoomClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return catalogMetadata("webinar", slug);
}

export default async function WebinarRoomPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getSessionUser();

  const webinar = await prisma.webinar.findUnique({
    where: { slug },
    include: {
      host: { select: { name: true, title: true, avatarUrl: true } },
      questions: {
        include: {
          author: { select: { name: true } },
          responder: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!webinar) notFound();
  // Drafts stay hidden from everyone except Admin and the host.
  if (!webinar.published && user?.role !== "ADMIN" && user?.id !== webinar.hostId) notFound();

  const reg = user
    ? await prisma.webinarRegistration.findUnique({
        where: { userId_webinarId: { userId: user.id, webinarId: webinar.id } },
      })
    : null;

  return (
    <WebinarRoomClient
      webinar={{
        id: webinar.id,
        slug: webinar.slug,
        title: webinar.title,
        description: webinar.description,
        dateLabel: webinar.dateLabel,
        priceCents: webinar.priceCents,
        seatsTotal: webinar.seatsTotal,
        seatsBooked: webinar.seatsBooked,
        meetingUrl: webinar.meetingUrl,
        replayUrl: webinar.replayUrl,
        status: webinar.status,
        host: webinar.host,
      }}
      initialRegistered={Boolean(reg) || user?.role === "ADMIN" || user?.id === webinar.hostId}
      initialQuestions={webinar.questions.map((q) => ({
        id: q.id,
        body: q.body,
        answer: q.answer,
        createdAt: q.createdAt.toISOString(),
        author: q.author,
        responder: q.responder,
      }))}
    />
  );
}
