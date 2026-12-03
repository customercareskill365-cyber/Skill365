"use client";

import React from "react";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, removeFromCart, clearCart } = useApp();

  if (!cartOpen) return null;

  const totalCents = cart.reduce((acc, item) => acc + item.priceCents, 0);

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={() => setCartOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-surface-container-lowest border-l border-outline-variant h-full flex flex-col shadow-xl">
        <div className="px-6 py-5 border-b border-outline-variant flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">
              shopping_cart
            </span>
            <h2 className="font-headline text-headline-sm text-on-surface">
              Your Cart ({cart.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
            className="inline-flex items-center justify-center w-9 h-9 rounded text-on-surface-variant hover:bg-surface-container-low hover:text-primary cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
          {cart.length === 0 ? (
            <div className="my-auto text-center py-10 flex flex-col items-center gap-3">
              <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-surface-container-low text-primary">
                <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                  shopping_bag
                </span>
              </span>
              <h3 className="font-title text-title-md text-on-surface">Your cart is empty</h3>
              <p className="font-body text-body-md text-on-surface-variant max-w-xs">
                Explore recorded courses, digital templates, AI prompt packs, or live webinars.
              </p>
              <Link
                href="/#courses"
                onClick={() => setCartOpen(false)}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-container"
              >
                Browse Catalog
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.itemType}-${item.slug}`}
                className="p-4 rounded-lg bg-surface-container-low border border-outline-variant flex items-start justify-between gap-3"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-primary">
                      {item.itemType === "COURSE"
                        ? "Course"
                        : item.itemType === "WEBINAR"
                        ? "Webinar"
                        : item.licenseTier
                        ? `${item.licenseTier} License`
                        : "Digital Product"}
                    </span>
                  </div>
                  <p className="font-title text-title-md text-on-surface truncate">
                    {item.title}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant truncate">
                    {item.subtitle}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                    {formatPrice(item.priceCents)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.slug, item.itemType)}
                    aria-label={`Remove ${item.title}`}
                    className="text-on-surface-variant hover:text-error text-label-sm font-label cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-outline-variant bg-surface-container-low flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="font-title text-title-md text-on-surface">Subtotal</span>
              <span className="font-mono text-title-lg font-bold text-primary tabular-nums">
                {formatPrice(totalCents, true)}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  lock
                </span>
                Proceed to Prototype Checkout
              </Link>
              <button
                type="button"
                onClick={clearCart}
                className="w-full py-2 text-center font-label text-label-md text-on-surface-variant hover:text-error cursor-pointer"
              >
                Clear Cart
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
