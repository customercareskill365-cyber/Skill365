import { getSiteSettings } from "@/lib/site-settings";
import { getSiteUrl } from "@/lib/site-url";

/** Prices are stored in paise; search engines want rupees. */
const rupees = (paise: number) => (paise / 100).toFixed(2);

/**
 * Structured data that tells Google what a page sells, so search results can
 * show the price. Ratings are left out on purpose until there are real reviews.
 */
export async function CatalogJsonLd({
  kind,
  name,
  description,
  path,
  priceCents,
  image,
}: {
  kind: "course" | "product";
  name: string;
  description: string;
  path: string;
  priceCents: number;
  image?: string | null;
}) {
  const [{ branding }, base] = await Promise.all([getSiteSettings(), getSiteUrl()]);
  const url = `${base}${path}`;
  const offer = {
    "@type": "Offer",
    price: rupees(priceCents),
    priceCurrency: "INR",
    availability: "https://schema.org/InStock",
    url,
    ...(kind === "course" ? { category: priceCents > 0 ? "Paid" : "Free" } : {}),
  };
  const provider = { "@type": "Organization", name: branding.siteName, url: base };
  const data =
    kind === "course"
      ? { "@context": "https://schema.org", "@type": "Course", name, description, url, provider, offers: offer }
      : {
          "@context": "https://schema.org",
          "@type": "Product",
          name,
          description,
          url,
          brand: { "@type": "Brand", name: branding.siteName },
          ...(image ? { image: image.startsWith("http") ? image : `${base}${image}` } : {}),
          offers: offer,
        };
  // "<" is escaped so text from Admin can never close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
