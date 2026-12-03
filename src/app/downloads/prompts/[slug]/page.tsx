import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";
import { PromptLibraryClient } from "@/components/downloads/PromptLibraryClient";

export const dynamic = "force-dynamic";

export default async function PurchasedPromptViewerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getSessionUser();
  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product) notFound();

  const access = user
    ? await prisma.productAccess.findUnique({
        where: { userId_productId: { userId: user.id, productId: product.id } },
      })
    : null;

  const allowed =
    Boolean(access) || user?.role === "ADMIN" || user?.role === "TRAINER";

  if (!allowed) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center flex flex-col items-center gap-4">
        <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-surface-container-low text-primary border border-outline-variant">
          <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
            lock
          </span>
        </span>
        <h1 className="font-headline text-headline-md text-on-surface">
          Access Required for {product.title}
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Sign in with an account that owns this prompt library or unlock it from the product detail page.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href={`/products/prompts/${product.slug}`}
            className="px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg"
          >
            View Product Details
          </Link>
          {!user && (
            <Link
              href="/signin"
              className="px-5 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-lg"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    );
  }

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

  return (
    <PromptLibraryClient
      product={{
        slug: product.slug,
        title: product.title,
        subtitle: product.subtitle,
        description: product.description,
      }}
      prompts={prompts}
      licenseTier={access?.licenseTier || "Staff"}
    />
  );
}
