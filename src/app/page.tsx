import { prisma } from "@/lib/prisma";
import { CatalogShowcase } from "@/components/home/CatalogShowcase";
import { withHonestBundlePrices } from "@/lib/bundle-value";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [courses, products, webinars] = await Promise.all([
    prisma.course.findMany({
      where: { published: true },
      include: {
        instructor: {
          select: { name: true, title: true, avatarUrl: true },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.product.findMany({
      where: { published: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.webinar.findMany({
      where: { published: true },
      include: {
        host: {
          select: { name: true, title: true, avatarUrl: true },
        },
      },
      orderBy: { scheduledAt: "asc" },
    }),
  ]);

  return (
    <CatalogShowcase
      courses={courses}
      products={await withHonestBundlePrices(products)}
      webinars={webinars}
    />
  );
}
