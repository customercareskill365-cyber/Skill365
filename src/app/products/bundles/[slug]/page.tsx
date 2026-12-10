import type { Metadata } from "next";
import { catalogMetadata } from "@/lib/page-metadata";
import Link from "next/link";
import { CatalogJsonLd } from "@/components/seo/JsonLd";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatPrice, safeJsonParse } from "@/lib/format";
import { bundleValue, honestBundleBadge } from "@/lib/bundle-value";
import { BundleCheckoutCard } from "@/components/products/BundleCheckoutCard";
import { Icon } from "@/components/ui/Icon";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return catalogMetadata("product", slug);
}

export default async function BundleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product) notFound();

  const user = await getSessionUser();
  // Drafts stay hidden from everyone except Admin.
  if (!product.published && user?.role !== "ADMIN") notFound();
  const access = user
    ? await prisma.productAccess.findUnique({
        where: { userId_productId: { userId: user.id, productId: product.id } },
      })
    : null;

  const bundledSlugs = safeJsonParse<string[]>(product.bundleItemSlugs, []);
  const highlights = safeJsonParse<string[]>(product.highlightsJson, []);

  const [includedCourses, includedProducts] = await Promise.all([
    prisma.course.findMany({ where: { slug: { in: bundledSlugs } } }),
    prisma.product.findMany({ where: { slug: { in: bundledSlugs } } }),
  ]);

  const itemized = [
    ...includedCourses.map((c) => ({
      icon: "play_lesson",
      title: `${c.title} (Course)`,
      sub: c.lessonCountLabel,
      priceCents: c.priceCents,
      href: `/courses/${c.slug}`,
    })),
    ...includedProducts.map((p) => ({
      icon: p.icon,
      title: p.title,
      sub: p.subtitle,
      priceCents: p.priceCents,
      href:
        p.kind === "PROMPT_LIBRARY"
          ? `/products/prompts/${p.slug}`
          : `/products/templates/${p.slug}`,
    })),
  ];

  // Work out the value from the items that are really in the bundle, so the
  // "total value" and savings stay true if an item is removed or deleted.
  const value = bundleValue(product.priceCents, itemized.map((item) => item.priceCents));
  const { totalValueCents, savingsCents } = value;
  const savingsBadge =
    savingsCents > 0 ? `You save ${formatPrice(savingsCents)} (${value.savingsPercent}% off)` : null;
  const badge = honestBundleBadge(product.badge, value);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 w-full">
      <CatalogJsonLd kind="product" name={product.title} description={product.description} path={`/products/bundles/${product.slug}`} priceCents={product.priceCents} image={product.imageUrl} />
      <div className="mb-8">
        <Link
          href="/#products"
          className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:text-primary-container transition-colors duration-state-change"
        >
          <Icon name="arrow_back" className="text-[18px]" />
          <span>Back to templates</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 flex flex-col gap-8">
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden">
            <div className="aspect-video w-full bg-surface-container-low border-b border-outline-variant overflow-hidden">
              <img
                src={product.imageUrl || "/images/bundle-ai-builder.png"}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-label text-label-md text-tertiary">{badge}</span>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {itemized.length} {itemized.length === 1 ? "item" : "items"} included
                </span>
              </div>

              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
                {product.title}
              </h1>

              <p className="font-body text-body-lg text-on-surface-variant text-pretty">
                {product.description}
              </p>
            </div>
          </section>

          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-headline text-headline-md text-on-surface">
                What you get
              </h2>
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {formatPrice(totalValueCents)} if bought separately
              </span>
            </div>

            <div className="divide-y divide-outline-variant border border-outline-variant rounded-md">
              {itemized.map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-surface-container-low transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate">
                        {item.title}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant truncate">
                        {item.sub}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-mono-md text-on-surface-variant tabular-nums shrink-0">
                    {formatPrice(item.priceCents)}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <BundleCheckoutCard
          bundle={{
            slug: product.slug,
            title: product.title,
            subtitle: product.subtitle,
            priceCents: product.priceCents,
            compareAtCents: savingsCents > 0 ? totalValueCents : null,
            savingsBadge,
            imageUrl: product.imageUrl,
          }}
          highlights={highlights}
          alreadyOwned={Boolean(access)}
        />
      </div>
    </div>
  );
}
