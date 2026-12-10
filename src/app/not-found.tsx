import Link from "next/link";
import { RabbitMascot } from "@/components/mascot/RabbitMascot";
import { getSiteSettings } from "@/lib/site-settings";

export default async function NotFound() {
  const { customer } = await getSiteSettings();
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 flex flex-col items-start gap-5">
      {customer.showMascot && <RabbitMascot />}
      <p className="font-label text-label-lg text-primary">Error 404</p>
      <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
        This page doesn&rsquo;t exist
      </h1>
      <p className="font-body text-body-lg text-on-surface-variant max-w-xl">
        The link may be old or mistyped. Everything we offer is listed on the courses page and the
        home page.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/courses"
          className="px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container"
        >
          See all courses
        </Link>
        <Link
          href="/"
          className="px-5 py-2.5 rounded border border-outline-variant text-on-surface font-label text-label-lg hover:border-primary"
        >
          Go to the home page
        </Link>
      </div>
    </div>
  );
}
