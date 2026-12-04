"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";

interface WebinarQuestion {
  id: string;
  body: string;
  answer: string | null;
  createdAt: string;
  author: { name: string };
  responder: { name: string } | null;
}

export function WebinarRoomClient({
  webinar,
  initialRegistered,
  initialQuestions,
}: {
  webinar: {
    id: string;
    slug: string;
    title: string;
    description: string;
    dateLabel: string;
    priceCents: number;
    seatsTotal: number;
    seatsBooked: number;
    meetingUrl: string;
    replayUrl: string | null;
    status: string;
    host: { name: string; title: string | null; avatarUrl: string | null };
  };
  initialRegistered: boolean;
  initialQuestions: WebinarQuestion[];
}) {
  const router = useRouter();
  const { user, addToCart, showToast } = useApp();
  const [registered, setRegistered] = useState(initialRegistered);
  const [seatsBooked, setSeatsBooked] = useState(webinar.seatsBooked);
  const [reserving, setReserving] = useState(false);

  const [questions, setQuestions] = useState<WebinarQuestion[]>(initialQuestions);
  const [questionText, setQuestionText] = useState("");
  const [posting, setPosting] = useState(false);

  const seatsLeft = Math.max(0, webinar.seatsTotal - seatsBooked);
  const isHostOrAdmin = user?.role === "TRAINER" || user?.role === "ADMIN";
  const isUpcoming = webinar.status === "UPCOMING";

  async function handleReserveSeat() {
    if (webinar.priceCents > 0) {
      addToCart({
        itemType: "WEBINAR",
        slug: webinar.slug,
        title: webinar.title,
        subtitle: webinar.dateLabel,
        priceCents: webinar.priceCents,
      });
      router.push("/checkout");
      return;
    }

    if (!user) {
      router.push("/signin");
      return;
    }

    setReserving(true);
    try {
      const res = await fetch(`/api/webinars/${webinar.slug}/register`, {
        method: "POST",
      });
      if (res.ok) {
        setRegistered(true);
        setSeatsBooked((s) => s + 1);
        showToast("Seat confirmed for live webinar!");
      }
    } finally {
      setReserving(false);
    }
  }

  async function handleAskQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!questionText.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          webinarId: webinar.id,
          body: questionText.trim(),
        }),
      });
      const data = (await res.json()) as { question?: WebinarQuestion; error?: string };
      if (res.ok && data.question) {
        setQuestions((prev) => [data.question!, ...prev]);
        setQuestionText("");
        showToast("Question added to Live Q&A queue");
      } else {
        showToast(data.error || "Sign in to post a Q&A question");
      }
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-8 w-full">
      <div>
        <Link
          href={isHostOrAdmin ? "/trainer" : registered ? "/dashboard" : "/#webinars"}
          className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:text-primary-container"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          {isHostOrAdmin
            ? "Back to Trainer Studio"
            : registered
            ? "Back to Dashboard"
            : "Back to Upcoming Webinars"}
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 flex flex-col gap-6">
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-md">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  videocam
                </span>
                {webinar.status} · {seatsLeft} Seats Left
              </span>
              <span className="font-mono text-mono-md text-primary tabular-nums">
                {webinar.dateLabel}
              </span>
            </div>

            <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
              {webinar.title}
            </h1>

            <p className="font-body text-body-lg text-on-surface-variant">
              {webinar.description}
            </p>

            <div className="pt-4 border-t border-outline-variant flex items-center gap-3">
              <img
                src={webinar.host.avatarUrl || "/images/avatar-elena.png"}
                alt={webinar.host.name}
                className="w-12 h-12 rounded-full object-cover border border-outline-variant"
              />
              <div>
                <p className="font-title text-title-md text-on-surface">{webinar.host.name}</p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {webinar.host.title || "Skill 365 Instructor"}
                </p>
              </div>
            </div>
          </section>

          {/* Live Q&A / Session Thread */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5">
            <h2 className="font-headline text-headline-md text-on-surface">
              Pre-Session &amp; Live Q&amp;A ({questions.length})
            </h2>

            {user ? (
              <form onSubmit={handleAskQuestion} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Submit a topic or question for the live Q&A..."
                  className="flex-1 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                />
                <button
                  type="submit"
                  disabled={posting || !questionText.trim()}
                  className="px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer disabled:opacity-50"
                >
                  {posting ? "Sending..." : "Submit Question"}
                </button>
              </form>
            ) : (
              <p className="font-body text-body-sm text-on-surface-variant">
                <Link href="/signin" className="text-primary font-label hover:underline">
                  Sign in
                </Link>{" "}
                to post questions for the host.
              </p>
            )}

            <div className="flex flex-col gap-3">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-title text-title-md text-on-surface">
                      {q.author.name}
                    </span>
                    <span className="font-label text-[11px] text-primary">
                      {q.answer ? "Host Replied" : "Queued for Live Q&A"}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface">{q.body}</p>
                  {q.answer && (
                    <div className="pl-3 border-l-2 border-primary">
                      <p className="font-label text-label-sm text-primary">
                        {q.responder?.name || webinar.host.name}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant">{q.answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Waiting Room Access Card */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5">
          <div className="flex items-center justify-between pb-4 border-b border-outline-variant">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Waiting Room Access
            </h2>
            <span className="font-headline text-headline-md text-primary tabular-nums">
              {formatPrice(webinar.priceCents)}
            </span>
          </div>

          {isHostOrAdmin || registered ? (
            <div className="flex flex-col gap-4">
              {isHostOrAdmin ? (
                <div className="p-4 rounded-md bg-surface-container-low border border-primary flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-primary shrink-0" aria-hidden="true">
                    co_present
                  </span>
                  <div className="flex flex-col gap-1.5">
                    <p className="font-title text-title-md text-on-surface">Host View</p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {isUpcoming
                        ? "Live session link activates 15 minutes before kickoff."
                        : "Session room is active for registered attendees."}
                    </p>
                    <Link
                      href="/trainer"
                      className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        arrow_back
                      </span>
                      Back to Trainer Studio
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-md bg-surface-container-low border border-primary flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-primary shrink-0" aria-hidden="true">
                    check_circle
                  </span>
                  <div>
                    <p className="font-title text-title-md text-on-surface">Your seat is confirmed</p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {isUpcoming
                        ? "Live session link activates 15 minutes before kickoff. Replay will be emailed automatically."
                        : "Join link is active now. Replay will be emailed automatically."}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <a
                  href={webinar.meetingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    video_call
                  </span>
                  {isUpcoming ? "Preview Waiting Room Link" : "Open Live Meeting Room"}
                </a>
                {isUpcoming && (
                  <p className="font-body text-body-sm text-on-surface-variant text-center">
                    Live session link activates 15 minutes before kickoff.
                  </p>
                )}
              </div>

              <a
                href={`/api/webinars/${webinar.slug}/ics`}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-surface-container-low text-primary border border-outline-variant hover:border-primary font-label text-label-md"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  calendar_add_on
                </span>
                Download Calendar Invite (.ics)
              </a>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <button
                type="button"
                disabled={reserving}
                onClick={handleReserveSeat}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  event_available
                </span>
                {reserving
                  ? "Confirming Seat..."
                  : webinar.priceCents === 0
                  ? "Reserve Free Seat"
                  : `Reserve Seat · ${formatPrice(webinar.priceCents)}`}
              </button>
              <a
                href={`/api/webinars/${webinar.slug}/ics`}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-surface-container-low font-label text-label-md"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  calendar_add_on
                </span>
                Save Placeholder to Calendar (.ics)
              </a>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
