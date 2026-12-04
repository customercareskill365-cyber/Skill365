"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";

interface CourseCheckoutPanelProps {
  course: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    priceCents: number;
    lessonCountLabel: string;
    imageUrl: string;
  };
  alreadyEnrolled: boolean;
}

export function CourseCheckoutPanel({
  course,
  alreadyEnrolled,
}: CourseCheckoutPanelProps) {
  const { user, refreshUser, addToCart, showToast } = useApp();
  const [addonChecked, setAddonChecked] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cardNumber, setCardNumber] = useState("4242 •••• •••• 4242");
  const [expiry, setExpiry] = useState("12 / 28");
  const [cvc, setCvc] = useState("424");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [enrolledNow, setEnrolledNow] = useState(alreadyEnrolled);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
    }
  }, [user]);

  const addonCents = addonChecked ? 3900 : 0;
  const totalCents = course.priceCents + addonCents;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [{ itemType: "COURSE", slug: course.slug }],
          addonPack: addonChecked,
          customerName: name.trim(),
          customerEmail: email.trim(),
          cardLast4: cardNumber.replace(/\D/g, "").slice(-4) || "4242",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to complete prototype enrollment");
        return;
      }
      await refreshUser();
      setConfirmed(true);
      setEnrolledNow(true);
      showToast("Enrollment confirmed! Course unlocked.");
    } catch {
      setError("Network error while confirming enrollment");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <aside id="checkout-panel" className="lg:col-span-5 lg:sticky lg:top-24">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-outline-variant">
          <h2 className="font-headline text-headline-sm text-on-surface">Order Summary</h2>
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-surface-container-low text-primary border border-outline-variant">
            <span className="font-label text-label-md">
              {enrolledNow ? "Enrolled" : "Instant Access"}
            </span>
          </span>
        </div>

        {enrolledNow && !confirmed ? (
          <div className="flex flex-col gap-4">
            <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex items-start gap-3">
              <span className="material-symbols-outlined text-[22px] text-primary shrink-0" aria-hidden="true">
                verified
              </span>
              <div className="flex flex-col gap-1">
                <span className="font-title text-title-md text-on-surface">
                  You’re enrolled in this course
                </span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Pick up your recorded lessons, downloadable starter kits, and certificate tracking right away.
                </span>
              </div>
            </div>
            <Link
              href={`/learn/${course.slug}`}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                play_arrow
              </span>
              <span>Start / Resume Course</span>
            </Link>
            <Link
              href="/dashboard"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-surface-container-low font-label text-label-md"
            >
              Go to Learning Dashboard
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-title text-title-md text-on-surface">{course.title}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Recorded Course · Lifetime Access
                  </p>
                </div>
                <span className="font-title text-title-md text-on-surface tabular-nums">
                  {formatPrice(course.priceCents)}
                </span>
              </div>

              <label className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant flex items-start gap-3 cursor-pointer hover:border-primary transition-colors duration-state-change">
                <input
                  id="bundle-addon"
                  type="checkbox"
                  checked={addonChecked}
                  onChange={(e) => setAddonChecked(e.target.checked)}
                  className="mt-1 rounded border-outline text-primary focus:ring-primary"
                />
                <span className="flex-1 flex flex-col gap-0.5">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-title text-title-md text-on-surface">
                      Add Prompt &amp; Template Pack
                    </span>
                    <span className="font-mono text-mono-md text-primary tabular-nums">+$39</span>
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Includes Executive AI Prompt Library + Notion Creator OS (save 42% at checkout).
                  </span>
                </span>
              </label>
            </div>

            <div className="pt-4 border-t border-outline-variant flex flex-col gap-2">
              <div className="flex items-center justify-between text-body-md text-on-surface-variant">
                <span>Subtotal</span>
                <span className="font-mono text-mono-md tabular-nums">
                  {formatPrice(totalCents, true)}
                </span>
              </div>
              <div className="flex items-center justify-between text-title-lg text-on-surface pt-2 border-t border-outline-variant">
                <span className="font-title">Total</span>
                <span className="font-headline text-primary tabular-nums">
                  {formatPrice(totalCents, true)}
                </span>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded bg-error-container text-on-error-container font-body text-body-sm"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="checkout-name"
                  className="font-label text-label-md text-on-surface"
                >
                  Full Name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="checkout-email"
                  className="font-label text-label-md text-on-surface"
                >
                  Email for Course Access
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jordan@company.com"
                  className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="checkout-card"
                    className="font-label text-label-md text-on-surface"
                  >
                    Card Details (Prototype Mode)
                  </label>
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    No live charge
                  </span>
                </div>
                <input
                  id="checkout-card"
                  type="text"
                  required
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="4242 •••• •••• 4242"
                  className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-mono-md focus:border-primary focus:ring-primary"
                />
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <input
                    type="text"
                    required
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    placeholder="MM / YY"
                    aria-label="Card expiration date"
                    className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-mono-md focus:border-primary focus:ring-primary"
                  />
                  <input
                    type="text"
                    required
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value)}
                    placeholder="CVC"
                    aria-label="Card CVC"
                    className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-mono-md focus:border-primary focus:ring-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || confirmed}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  lock
                </span>
                <span className="font-label text-label-lg">
                  {confirmed
                    ? "Enrollment Confirmed"
                    : submitting
                    ? "Confirming Enrollment..."
                    : `Complete Purchase · ${formatPrice(totalCents)}`}
                </span>
              </button>

              {!confirmed && (
                <button
                  type="button"
                  onClick={() =>
                    addToCart({
                      itemType: "COURSE",
                      slug: course.slug,
                      title: course.title,
                      subtitle: course.lessonCountLabel,
                      priceCents: course.priceCents,
                      imageUrl: course.imageUrl,
                    })
                  }
                  className="w-full py-2 rounded border border-outline-variant bg-surface-container-lowest text-primary hover:bg-surface-container-low font-label text-label-md cursor-pointer"
                >
                  Or Add Course to Cart
                </button>
              )}
            </form>

            {confirmed && (
              <div
                role="status"
                className="p-4 rounded-md bg-surface-container-low border border-primary flex flex-col gap-3"
              >
                <div className="flex items-start gap-2.5 text-primary">
                  <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                    check_circle
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-title text-title-md">Enrollment Confirmed</span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Course access{addonChecked ? " and your Prompt & Template Pack" : ""} have been unlocked for {email}.
                    </span>
                  </div>
                </div>
                <Link
                  href={`/learn/${course.slug}`}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    play_arrow
                  </span>
                  Start Learning Now
                </Link>
              </div>
            )}
          </>
        )}

        <div className="pt-4 border-t border-outline-variant grid grid-cols-3 gap-2 text-center">
          <div className="flex flex-col items-center gap-1">
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
              verified_user
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              30-day guarantee
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
              all_inclusive
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Lifetime updates
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
              https
            </span>
            <span className="font-body text-body-sm text-on-surface-variant">
              Prototype ready
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
