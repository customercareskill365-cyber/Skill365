"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";

export default function UnifiedCheckoutPage() {
  const { user, cart, removeFromCart, clearCart, refreshUser, showToast } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cardNumber, setCardNumber] = useState("4242 •••• •••• 4242");
  const [expiry, setExpiry] = useState("12 / 28");
  const [cvc, setCvc] = useState("424");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<{
    orderNumber: string;
    totalCents: number;
    itemsCount: number;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
    }
  }, [user]);

  const totalCents = cart.reduce((acc, i) => acc + i.priceCents, 0);

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            itemType: item.itemType,
            slug: item.slug,
            licenseTier: item.licenseTier || "Solo",
          })),
          customerName: name.trim(),
          customerEmail: email.trim(),
          cardLast4: cardNumber.replace(/\D/g, "").slice(-4) || "4242",
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        order?: { orderNumber: string; totalCents: number; items: unknown[] };
      };
      if (!res.ok || !data.order) {
        setError(data.error || "Unable to complete prototype checkout");
        return;
      }

      setOrderResult({
        orderNumber: data.order.orderNumber,
        totalCents: data.order.totalCents,
        itemsCount: data.order.items.length,
      });
      clearCart();
      await refreshUser();
      showToast("Order confirmed! Items unlocked in your workspace.");
    } catch {
      setError("Network error completing prototype checkout");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 w-full">
      <div className="mb-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:text-primary-container"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          Back to Catalog
        </Link>
      </div>

      <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface mb-8">
        Prototype Checkout
      </h1>

      {orderResult ? (
        <div className="bg-surface-container-lowest border border-primary rounded-lg p-8 shadow-sm flex flex-col gap-5 max-w-2xl">
          <div className="flex items-center gap-3 text-primary">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-container-low border border-outline-variant">
              <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                check_circle
              </span>
            </span>
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                Order Confirmed
              </h2>
              <p className="font-mono text-mono-md text-primary">
                {orderResult.orderNumber} · {formatPrice(orderResult.totalCents, true)}
              </p>
            </div>
          </div>
          <p className="font-body text-body-lg text-on-surface-variant">
            All {orderResult.itemsCount} item(s) have been unlocked for your Skill 365 learning workspace (no live payment was charged in prototype mode).
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                space_dashboard
              </span>
              Go to Learning Dashboard
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-surface-container-low font-label text-label-lg"
            >
              Continue Browsing
            </Link>
          </div>
        </div>
      ) : cart.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-10 text-center flex flex-col items-center gap-4">
          <span className="material-symbols-outlined text-[36px] text-primary" aria-hidden="true">
            shopping_cart
          </span>
          <h2 className="font-headline text-headline-sm text-on-surface">Your cart is empty</h2>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            Add recorded courses, digital templates, AI prompt libraries, bundles, or paid webinar seats from the catalog first.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg"
          >
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-on-surface pb-3 border-b border-outline-variant">
              Cart Items ({cart.length})
            </h2>
            <div className="flex flex-col gap-3">
              {cart.map((item) => (
                <div
                  key={`${item.itemType}-${item.slug}`}
                  className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <span className="font-label text-label-sm text-primary uppercase">
                      {item.itemType}
                      {item.licenseTier ? ` · ${item.licenseTier}` : ""}
                    </span>
                    <p className="font-title text-title-md text-on-surface truncate">
                      {item.title}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant truncate">
                      {item.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                      {formatPrice(item.priceCents)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.slug, item.itemType)}
                      className="text-on-surface-variant hover:text-error font-label text-label-sm cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-5">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <h2 className="font-headline text-headline-sm text-on-surface">Order Summary</h2>
              <span className="font-headline text-headline-md text-primary tabular-nums">
                {formatPrice(totalCents, true)}
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded bg-error-container text-on-error-container font-body text-body-sm"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleCheckout} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="uc-name" className="font-label text-label-md text-on-surface">
                  Full Name
                </label>
                <input
                  id="uc-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="uc-email" className="font-label text-label-md text-on-surface">
                  Account Email
                </label>
                <input
                  id="uc-email"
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
                  <label htmlFor="uc-card" className="font-label text-label-md text-on-surface">
                    Card Details (Prototype)
                  </label>
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    No live charge
                  </span>
                </div>
                <input
                  id="uc-card"
                  type="text"
                  required
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-mono-md focus:border-primary focus:ring-primary"
                />
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <input
                    type="text"
                    required
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    aria-label="Expiration"
                    className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-mono-md focus:border-primary focus:ring-primary"
                  />
                  <input
                    type="text"
                    required
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value)}
                    aria-label="CVC"
                    className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-mono-md focus:border-primary focus:ring-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  lock
                </span>
                {submitting
                  ? "Confirming Order..."
                  : `Complete Purchase · ${formatPrice(totalCents)}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
