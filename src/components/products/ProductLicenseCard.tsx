"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";

interface ProductLicenseCardProps {
  product: {
    id: string;
    slug: string;
    kind: "TEMPLATE" | "PROMPT_LIBRARY" | "BUNDLE";
    title: string;
    subtitle: string;
    priceCents: number;
    teamPriceCents: number | null;
    imageUrl: string | null;
  };
  soloLabel: string;
  soloDescription: string;
  teamLabel: string;
  teamDescription: string;
  ctaPrefix: string;
  bullets: Array<{ icon: string; text: string }>;
  alreadyOwned: boolean;
}

export function ProductLicenseCard({
  product,
  soloLabel,
  soloDescription,
  teamLabel,
  teamDescription,
  ctaPrefix,
  bullets,
  alreadyOwned,
}: ProductLicenseCardProps) {
  const router = useRouter();
  const { addToCart, setCartOpen } = useApp();
  const [tier, setTier] = useState<"Solo" | "Team">("Solo");

  const activePriceCents =
    tier === "Team" && product.teamPriceCents ? product.teamPriceCents : product.priceCents;

  const downloadHref =
    product.kind === "PROMPT_LIBRARY"
      ? `/downloads/prompts/${product.slug}`
      : `/downloads/templates/${product.slug}`;

  return (
    <aside className="lg:col-span-5 lg:sticky lg:top-24">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">
              {alreadyOwned ? "License Active" : "Select License"}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">{product.subtitle}</p>
          </div>
          <span className="font-headline text-headline-md text-primary tabular-nums">
            {formatPrice(activePriceCents)}
          </span>
        </div>

        {alreadyOwned ? (
          <div className="flex flex-col gap-3">
            <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex items-start gap-2.5">
              <span className="material-symbols-outlined text-[20px] text-primary shrink-0" aria-hidden="true">
                verified
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                You already own this digital product in your Skill 365 workspace.
              </span>
            </div>
            <Link
              href={downloadHref}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                open_in_new
              </span>
              Open in Workspace
            </Link>
            <a
              href={`/api/downloads/${product.slug}`}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:bg-surface-container-low font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                download
              </span>
              Download Starter Pack
            </a>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-3">
              <label
                className={`p-4 rounded-md border flex items-start gap-3 cursor-pointer transition-colors ${
                  tier === "Solo"
                    ? "bg-surface-container-low border-primary"
                    : "bg-surface-container-lowest border-outline-variant hover:border-primary"
                }`}
              >
                <input
                  type="radio"
                  name="product-license"
                  checked={tier === "Solo"}
                  onChange={() => setTier("Solo")}
                  className="mt-1 text-primary focus:ring-primary"
                />
                <span className="flex-1 flex flex-col gap-0.5">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-title text-title-md text-on-surface">{soloLabel}</span>
                    <span className="font-mono text-mono-md text-primary tabular-nums">
                      {formatPrice(product.priceCents)}
                    </span>
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {soloDescription}
                  </span>
                </span>
              </label>

              {product.teamPriceCents && (
                <label
                  className={`p-4 rounded-md border flex items-start gap-3 cursor-pointer transition-colors ${
                    tier === "Team"
                      ? "bg-surface-container-low border-primary"
                      : "bg-surface-container-lowest border-outline-variant hover:border-primary"
                  }`}
                >
                  <input
                    type="radio"
                    name="product-license"
                    checked={tier === "Team"}
                    onChange={() => setTier("Team")}
                    className="mt-1 text-primary focus:ring-primary"
                  />
                  <span className="flex-1 flex flex-col gap-0.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-title text-title-md text-on-surface">{teamLabel}</span>
                      <span className="font-mono text-mono-md text-primary tabular-nums">
                        {formatPrice(product.teamPriceCents)}
                      </span>
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {teamDescription}
                    </span>
                  </span>
                </label>
              )}
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  addToCart({
                    itemType: "PRODUCT",
                    slug: product.slug,
                    title: product.title,
                    subtitle: product.subtitle,
                    priceCents: activePriceCents,
                    licenseTier: tier,
                    imageUrl: product.imageUrl,
                  });
                  router.push("/checkout");
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  shopping_bag
                </span>
                <span>
                  {ctaPrefix} · {formatPrice(activePriceCents)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  addToCart({
                    itemType: "PRODUCT",
                    slug: product.slug,
                    title: product.title,
                    subtitle: product.subtitle,
                    priceCents: activePriceCents,
                    licenseTier: tier,
                    imageUrl: product.imageUrl,
                  });
                  setCartOpen(true);
                }}
                className="w-full py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-primary hover:bg-surface-container-low font-label text-label-md cursor-pointer"
              >
                Add to Cart
              </button>
            </div>
          </>
        )}

        <div className="pt-4 border-t border-outline-variant flex flex-col gap-2.5">
          {bullets.map((b) => (
            <div key={b.text} className="flex items-center gap-2.5 text-body-sm text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                {b.icon}
              </span>
              <span>{b.text}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
