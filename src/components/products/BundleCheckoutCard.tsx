"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";

export function BundleCheckoutCard({
  bundle,
  highlights,
  alreadyOwned,
}: {
  bundle: {
    slug: string;
    title: string;
    subtitle: string;
    priceCents: number;
    compareAtCents: number | null;
    savingsBadge: string | null;
    imageUrl: string | null;
  };
  highlights: string[];
  alreadyOwned: boolean;
}) {
  const router = useRouter();
  const { addToCart, setCartOpen } = useApp();

  return (
    <aside className="lg:col-span-5 lg:sticky lg:top-24">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              {alreadyOwned ? "Bundle Unlocked" : "Bundle Price"}
            </h2>
            {bundle.savingsBadge && (
              <p className="font-label text-label-md text-tertiary">{bundle.savingsBadge}</p>
            )}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-headline text-headline-md text-primary tabular-nums">
              {formatPrice(bundle.priceCents)}
            </span>
            {bundle.compareAtCents && (
              <span className="font-body text-body-md text-on-surface-variant line-through tabular-nums">
                {formatPrice(bundle.compareAtCents)}
              </span>
            )}
          </div>
        </div>

        <ul className="flex flex-col gap-3">
          {highlights.map((h) => (
            <li key={h} className="flex items-start gap-2.5 text-body-md text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px] text-primary shrink-0 mt-0.5" aria-hidden="true">
                check_circle
              </span>
              <span>{h}</span>
            </li>
          ))}
        </ul>

        {alreadyOwned ? (
          <Link
            href="/dashboard"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              space_dashboard
            </span>
            Open Included Courses &amp; Downloads
          </Link>
        ) : (
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => {
                addToCart({
                  itemType: "PRODUCT",
                  slug: bundle.slug,
                  title: bundle.title,
                  subtitle: bundle.subtitle,
                  priceCents: bundle.priceCents,
                  licenseTier: "Solo",
                  imageUrl: bundle.imageUrl,
                });
                router.push("/checkout");
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                shopping_bag
              </span>
              Get Complete Bundle · {formatPrice(bundle.priceCents)}
            </button>
            <button
              type="button"
              onClick={() => {
                addToCart({
                  itemType: "PRODUCT",
                  slug: bundle.slug,
                  title: bundle.title,
                  subtitle: bundle.subtitle,
                  priceCents: bundle.priceCents,
                  licenseTier: "Solo",
                  imageUrl: bundle.imageUrl,
                });
                setCartOpen(true);
              }}
              className="w-full py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-primary hover:bg-surface-container-low font-label text-label-md cursor-pointer"
            >
              Add Bundle to Cart
            </button>
          </div>
        )}

        <div className="pt-4 border-t border-outline-variant flex items-center justify-between text-body-sm text-on-surface-variant">
          <span>30-day money-back guarantee</span>
          <span>Secure checkout</span>
        </div>
      </div>
    </aside>
  );
}
