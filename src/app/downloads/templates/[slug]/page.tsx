import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";
import { TemplateWorkspaceClient } from "@/components/downloads/TemplateWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function PurchasedTemplateViewerPage({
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
          Sign in with an account that owns this template or purchase a license to access the workspace.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href={`/products/templates/${product.slug}`}
            className="px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg"
          >
            View Template Details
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

  const modules = safeJsonParse<
    Array<{ icon: string; title: string; description: string }>
  >(product.modulesJson, []);

  return (
    <TemplateWorkspaceClient
      product={{
        slug: product.slug,
        title: product.title,
        subtitle: product.subtitle,
        description: product.description,
        imageUrl: product.imageUrl,
      }}
      modules={modules}
      licenseTier={access?.licenseTier || "Staff"}
    />
  );
}
