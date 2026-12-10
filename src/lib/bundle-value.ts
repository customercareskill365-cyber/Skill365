import type { Product } from "@prisma/client";
import { prisma } from "./prisma";
import { safeJsonParse } from "./format";

/** What a bundle's items cost one by one, and how much the bundle really saves. */
export interface BundleValue {
  totalValueCents: number;
  savingsCents: number;
  savingsPercent: number;
}

export function bundleValue(priceCents: number, itemPrices: number[]): BundleValue {
  const totalValueCents = itemPrices.reduce((acc, p) => acc + p, 0);
  const savingsCents = Math.max(0, totalValueCents - priceCents);
  const savingsPercent = totalValueCents > 0 ? Math.round((savingsCents / totalValueCents) * 100) : 0;
  return { totalValueCents, savingsCents, savingsPercent };
}

/**
 * Keeps any "Save N%" in a bundle's label true: the number is replaced with the
 * real saving, or removed when the bundle saves nothing.
 */
export function honestBundleBadge(badge: string, value: BundleValue): string {
  const savePattern = /\s*[·•|\-–—]?\s*save\s*\d+(\.\d+)?\s*%/i;
  if (!savePattern.test(badge)) return badge;
  if (value.savingsPercent > 0) return badge.replace(/save\s*\d+(\.\d+)?\s*%/i, `Save ${value.savingsPercent}%`);
  return badge.replace(savePattern, "").trim() || "Bundle";
}

/**
 * Home-page cards for bundles: the "was" price and badge come from the items
 * really included (the same sum the bundle page shows), never from typed-in numbers.
 */
export async function withHonestBundlePrices<T extends Product>(products: T[]): Promise<T[]> {
  const bundles = products.filter((p) => p.kind === "BUNDLE");
  if (bundles.length === 0) return products;
  const slugs = [...new Set(bundles.flatMap((b) => safeJsonParse<string[]>(b.bundleItemSlugs, [])))];
  const [courses, items] = await Promise.all([
    prisma.course.findMany({ where: { slug: { in: slugs } }, select: { slug: true, priceCents: true } }),
    prisma.product.findMany({ where: { slug: { in: slugs } }, select: { slug: true, priceCents: true } }),
  ]);
  const priceOf = new Map<string, number>();
  for (const c of courses) priceOf.set(c.slug, c.priceCents);
  for (const p of items) priceOf.set(p.slug, p.priceCents);

  return products.map((p) => {
    if (p.kind !== "BUNDLE") return p;
    const prices = safeJsonParse<string[]>(p.bundleItemSlugs, [])
      .map((s) => priceOf.get(s))
      .filter((v): v is number => typeof v === "number");
    const value = bundleValue(p.priceCents, prices);
    return {
      ...p,
      badge: honestBundleBadge(p.badge, value),
      compareAtCents: value.savingsCents > 0 ? value.totalValueCents : null,
      savingsBadge: null,
    };
  });
}
