"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";
import { BuyerDetailsFields, useBuyerDetails } from "@/components/checkout/BuyerDetailsFields";
import { Icon } from "@/components/ui/Icon";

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
  const addonChecked = false;
  const buyer = useBuyerDetails(user);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [enrolledNow, setEnrolledNow] = useState(alreadyEnrolled);

  const addonCents = addonChecked ? 3900 : 0;
  const totalCents = course.priceCents + addonCents;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const problem = buyer.validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [{ itemType: "COURSE", slug: course.slug }],
          addonPack: addonChecked,
          customerName: buyer.values.fullName.trim(),
          buyer: buyer.toPayload(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to complete enrollment");
        return;
      }
      await refreshUser();
      setConfirmed(true);
      setEnrolledNow(true);
      showToast("You are enrolled.");
    } catch {
      setError("Network error while confirming enrollment");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <aside id="checkout-panel" className="lg:col-span-5 lg:sticky lg:top-24">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-outline-variant">
          <h2 className="font-headline text-headline-sm text-on-surface">Your order</h2>
          <span className="inline-flex items-center text-on-surface-variant">
            <span className="font-label text-label-md">
              {enrolledNow ? "Enrolled" : ""}
            </span>
          </span>
        </div>

        {enrolledNow && !confirmed ? (
          <div className="flex flex-col gap-4">
            <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex items-start gap-3">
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
              <span>Open course</span>
            </Link>
            <Link
              href="/dashboard"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-surface-container-low font-label text-label-md"
            >
              Go to my courses
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-title text-title-md text-on-surface">{course.title}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Recorded course
                  </p>
                </div>
                <span className="font-title text-title-md text-on-surface tabular-nums">
                  {formatPrice(course.priceCents)}
                </span>
              </div>

            </div>

            <div className="pt-4 border-t border-outline-variant flex flex-col gap-2">
              <div className="flex items-center justify-between text-body-md text-on-surface-variant">
                <span>Subtotal</span>
                <span className="font-mono text-mono-md tabular-nums">
                  {formatPrice(totalCents)}
                </span>
              </div>
              <div className="flex items-center justify-between text-title-lg text-on-surface pt-2 border-t border-outline-variant">
                <span className="font-title">Total</span>
                <span className="font-headline text-primary tabular-nums">
                  {formatPrice(totalCents)}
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
              <BuyerDetailsFields
                idPrefix="checkout"
                user={user}
                values={buyer.values}
                onChange={buyer.setValues}
                hasSaved={buyer.hasSaved}
              />

              <p
                role="note"
                className="p-3 rounded bg-surface-container-low border border-outline-variant font-body text-body-sm text-on-surface-variant"
              >
                Online payments are coming soon. Free items can be claimed now; paid items will open
                for purchase once secure payments are switched on.
              </p>

              <p className="font-body text-body-sm text-on-surface-variant">
                By ordering you agree to our{" "}
                <Link href="/terms" className="text-primary underline underline-offset-2">Terms</Link> and{" "}
                <Link href="/refund-policy" className="text-primary underline underline-offset-2">
                  Refund Policy
                </Link>
                . All sales of digital products are final.
              </p>

              <button
                type="submit"
                disabled={submitting || confirmed || !user}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
              >
                <span className="font-label text-label-lg">
                  {confirmed
                    ? "Enrolled"
                    : submitting
                    ? "Confirming…"
                    : `Buy · ${formatPrice(totalCents)}`}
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
                  Add to cart instead
                </button>
              )}
            </form>

            {confirmed && (
              <div
                role="status"
                className="p-4 rounded-md bg-surface-container-low border border-primary flex flex-col gap-3"
              >
                <div className="flex items-start gap-2.5 text-primary">
                  <Icon name="check_circle" className="text-[20px] shrink-0" />
                  <div className="flex flex-col gap-0.5">
                    <span className="font-title text-title-md">You are enrolled</span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Course access{addonChecked ? " and your Prompt & Template Pack" : ""} have been unlocked for {user?.email}.
                    </span>
                  </div>
                </div>
                <Link
                  href={`/learn/${course.slug}`}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md"
                >
                  Start learning
                </Link>
              </div>
            )}
          </>
        )}

      </div>
    </aside>
  );
}
