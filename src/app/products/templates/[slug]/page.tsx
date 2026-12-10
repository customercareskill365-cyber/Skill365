import type { Metadata } from "next";
import { catalogMetadata } from "@/lib/page-metadata";
import Link from "next/link";
import { CatalogJsonLd } from "@/components/seo/JsonLd";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";
import { ProductLicenseCard } from "@/components/products/ProductLicenseCard";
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

export default async function TemplateDetailPage({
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

  const highlights = safeJsonParse<Array<{ label: string; sub: string }>>(
    product.highlightsJson,
    []
  );
  const modules = safeJsonParse<
    Array<{ icon: string; title: string; description: string }>
  >(product.modulesJson, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 w-full">
      <CatalogJsonLd kind="product" name={product.title} description={product.description} path={`/products/templates/${product.slug}`} priceCents={product.priceCents} image={product.imageUrl} />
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
                src={product.imageUrl || "/images/product-notion-os.png"}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-8 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-label text-label-md text-on-surface-variant">Template</span>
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

              {highlights.length > 0 && (
                <div className="pt-4 border-t border-outline-variant grid grid-cols-3 gap-4">
                  {highlights.map((h) => (
                    <div key={h.label} className="p-3 rounded-md bg-surface-container-low flex flex-col">
                      <span className="font-title text-title-md text-primary tabular-nums">
                        {h.label}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant">
                        {h.sub}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {modules.length > 0 && (
            <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-5">
              <h2 className="font-headline text-headline-md text-on-surface">
                Included modules
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {modules.map((mod) => (
                  <div
                    key={mod.title}
                    className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-2 text-primary">
                      <Icon name={mod.icon} className="text-[20px]" />
                      <h3 className="font-title text-title-md text-on-surface">
                        {mod.title}
                      </h3>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {mod.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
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
          soloDescription="For one person."
          teamLabel="Team licence (up to 10 people)"
          teamDescription="Share it inside your team or company."
          ctaPrefix="Buy template"
          bullets={[
            { icon: "", text: "Download right after purchase" },
          ]}
          alreadyOwned={Boolean(access)}
        />
      </div>
    </div>
  );
}
