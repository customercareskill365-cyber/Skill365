import type { Metadata } from "next";
import { catalogMetadata } from "@/lib/page-metadata";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";
import { ProductLicenseCard } from "@/components/products/ProductLicenseCard";
import { SamplePromptCard } from "@/components/products/SamplePromptCard";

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
      <div className="mb-8">
        <Link
          href="/#products"
          className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:text-primary-container transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Digital Products</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 flex flex-col gap-8">
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low text-primary border border-outline-variant">
                <span className="font-label text-label-md">Prompt Library</span>
              </span>
              <span className="font-mono text-mono-md text-primary tabular-nums">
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
          soloLabel="Individual License"
          soloDescription="Full library + quarterly prompt updates."
          teamLabel="Team Seat Pack (15 Users)"
          teamDescription="Shared internal prompt wiki for your team."
          ctaPrefix="Get Prompt Library"
          bullets={[
            { icon: "check_circle", text: "Works with ChatGPT, Claude & Gemini" },
            { icon: "verified_user", text: "30-day money-back guarantee" },
          ]}
          alreadyOwned={Boolean(access)}
        />
      </div>
    </div>
  );
}
