import type { Metadata } from "next";
import { catalogMetadata } from "@/lib/page-metadata";
import Link from "next/link";
import { CatalogJsonLd } from "@/components/seo/JsonLd";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";
import { ProductLicenseCard } from "@/components/products/ProductLicenseCard";
import { SamplePromptCard } from "@/components/products/SamplePromptCard";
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

export default async function PromptLibraryDetailPage({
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

  const categories = safeJsonParse<Array<{ count: string; label: string }>>(
    product.highlightsJson,
    []
  );
  const prompts = safeJsonParse<
    Array<{
      id: string;
      category: string;
      title: string;
      role: string;
      context: string;
      task: string[];
    }>
  >(product.samplePromptsJson, []);

  const featuredPrompt = prompts[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 w-full">
      <CatalogJsonLd kind="product" name={product.title} description={product.description} path={`/products/prompts/${product.slug}`} priceCents={product.priceCents} image={product.imageUrl} />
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
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                <span className="font-label text-label-md">Prompt library</span>
              </span>
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {product.subtitle}
              </span>
            </div>

            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
              {product.title}
            </h1>

            <p className="font-body text-body-lg text-on-surface-variant text-pretty">
              {product.description}
            </p>

            {categories.length > 0 && (
              <div className="pt-4 border-t border-outline-variant grid grid-cols-2 sm:grid-cols-4 gap-4">
                {categories.map((cat) => (
                  <div
                    key={cat.label}
                    className="p-3 rounded-md bg-surface-container-low flex flex-col"
                  >
                    <span className="font-title text-title-lg text-primary tabular-nums">
                      {cat.count}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {cat.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {featuredPrompt && <SamplePromptCard prompt={featuredPrompt} />}
        </div>

        <ProductLicenseCard
          product={{
            id: product.id,
            slug: product.slug,
            kind: product.kind,
            title: product.title,
            subtitle: product.subtitle,
            priceCents: product.priceCents,
            teamPriceCents: product.teamPriceCents,
            imageUrl: product.imageUrl,
          }}
          soloLabel="Personal licence"
          soloDescription="The full library, for one person."
          teamLabel="Team licence"
          teamDescription="Share the library inside your team."
          ctaPrefix="Buy prompts"
          bullets={[
            { icon: "", text: "Works with ChatGPT, Claude and Gemini" },
          ]}
          alreadyOwned={Boolean(access)}
        />
      </div>
    </div>
  );
}
