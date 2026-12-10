"use client";

import React, { useState } from "react";
import { useSiteSettings } from "@/components/providers/SiteSettingsProvider";
import type { PageSection } from "@/lib/site-settings-schema";
import {
  CtaBlock,
  FaqBlock,
  ImageBlock,
  StatsBlock,
  TextBlock,
  asList,
  text,
} from "@/components/home/PageBlocks";
import { ScrollHero } from "@/components/home/hero3d/ScrollHero";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProductKind } from "@prisma/client";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";

export interface HomeCourse {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  level: string;
  priceCents: number;
  lessonCountLabel: string;
  imageUrl: string;
  instructor: {
    name: string;
    title: string | null;
    avatarUrl: string | null;
  };
}

export interface HomeProduct {
  id: string;
  slug: string;
  kind: ProductKind;
  badge: string;
  icon: string;
  title: string;
  subtitle: string;
  description: string;
  priceCents: number;
  compareAtCents: number | null;
  imageUrl: string | null;
}

export interface HomeWebinar {
  id: string;
  slug: string;
  title: string;
  description: string;
  badge: string;
  icon: string;
  dateLabel: string;
  priceCents: number;
  seatsTotal: number;
  seatsBooked: number;
  host: {
    name: string;
    title: string | null;
    avatarUrl: string | null;
  };
}

function getProductHref(product: HomeProduct): string {
  if (product.kind === "TEMPLATE") return `/products/templates/${product.slug}`;
  if (product.kind === "PROMPT_LIBRARY") return `/products/prompts/${product.slug}`;
  return `/products/bundles/${product.slug}`;
}

function getProductButtonLabel(kind: ProductKind): string {
  if (kind === "TEMPLATE") return "Buy template";
  if (kind === "PROMPT_LIBRARY") return "Buy prompts";
  return "Buy bundle";
}

export function CatalogShowcase({
  courses,
  products,
  webinars,
}: {
  courses: HomeCourse[];
  products: HomeProduct[];
  webinars: HomeWebinar[];
}) {
  const router = useRouter();
  const { user, addToCart, showToast } = useApp();
  const [activeTab, setActiveTab] = useState<"ALL" | ProductKind>("ALL");
  const [reservingSlug, setReservingSlug] = useState<string | null>(null);

  const { homepage } = useSiteSettings();
  const filteredProducts =
    activeTab === "ALL" ? products : products.filter((p) => p.kind === activeTab);

  async function handleReserveWebinar(webinar: HomeWebinar) {
    if (webinar.priceCents > 0) {
      addToCart({
        itemType: "WEBINAR",
        slug: webinar.slug,
        title: webinar.title,
        subtitle: webinar.dateLabel,
        priceCents: webinar.priceCents,
      });
      return;
    }

    if (!user) {
      router.push(`/webinars/${webinar.slug}`);
      return;
    }

    setReservingSlug(webinar.slug);
    try {
      const res = await fetch(`/api/webinars/${webinar.slug}/register`, {
        method: "POST",
      });
      if (res.ok) {
        showToast("Seat confirmed. Opening the waiting room…");
        router.push(`/webinars/${webinar.slug}`);
      } else {
        showToast("Could not reserve seat right now");
      }
    } finally {
      setReservingSlug(null);
    }
  }

  function renderSection(section: PageSection, bg: string) {
    const data = section.data;
    const id = section.id;
    switch (section.type) {
      case "hero": {
        const stats = asList(data.stats).map((row) => ({
          value: text(row.value),
          label: text(row.label),
        }));
        const intro = (
          <>
                {text(data.badge) && (
                <p className="font-label text-label-lg text-primary">{text(data.badge)}</p>
                )}

                <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
                  {text(data.title)}
                </h1>

                <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                  {text(data.subtitle)}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  {text(data.primaryLabel) && (
                  <a
                    href={text(data.primaryHref) || "#courses"}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change"
                  >
                    <span className="font-label text-label-lg">{text(data.primaryLabel)}</span>
                  </a>
                  )}

                  {text(data.secondaryLabel) && (
                  <a
                    href={text(data.secondaryHref) || "#products"}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-surface-container-lowest text-on-surface border border-outline hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change"
                  >
                    <span className="font-label text-label-lg">{text(data.secondaryLabel)}</span>
                  </a>
                  )}
                </div>
          </>
        );
        const extra = (
          <>
                {stats.length > 0 && (
                <div className="pt-4 border-t border-outline-variant grid grid-cols-3 gap-6">
                  {stats.map((stat, index) => (
                  <div key={index} className="flex flex-col">
                    <span className="font-headline text-headline-sm text-on-surface tabular-nums">
                      {stat.value}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {stat.label}
                    </span>
                  </div>
                  ))}
                </div>
                )}
          </>
        );
        if (text(data.visual) !== "image") {
          return (
            <ScrollHero
              id={id}
              className={`${bg} border-b border-outline-variant`}
              intro={intro}
              extra={extra}
              fallbackSrc={text(data.imageUrl) || "/images/hero-learning.jpg"}
              fallbackAlt={text(data.imageAlt)}
            />
          );
        }
        return (
          <section id={id} className={`${bg} border-b border-outline-variant`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-6 flex flex-col gap-6">
                {intro}
                {extra}
              </div>

              <div className="lg:col-span-6">
                <div>
                  <img
                    src={text(data.imageUrl) || "/images/hero-learning.jpg"}
                    alt={text(data.imageAlt)}
                    className="w-full aspect-video object-cover rounded-lg border border-outline-variant"
                  />
                  {(text(data.cardTitle) || text(data.cardSubtitle)) && (
                  <div className="mt-3 flex items-baseline justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col">
                        <span className="font-title text-title-md text-on-surface">
                          {text(data.cardTitle)}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {text(data.cardSubtitle)}
                        </span>
                      </div>
                    </div>
                    <span className="font-body text-body-sm text-on-surface-variant tabular-nums">{text(data.cardTag)}</span>
                  </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      }
      case "courses":
        // An empty section reads as an unfinished template, so it stays hidden until a course is published.
        if (courses.length === 0) return null;
        return (
          <section id="courses" className={`${bg} border-b border-outline-variant`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                <div className="flex flex-col gap-2">
                  <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
                    {text(data.heading)}
                  </h2>
                  <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                    {text(data.subheading)}
                  </p>
                </div>
                <Link
                  href={user ? "/dashboard" : "/signin"}
                  className="font-label text-label-lg text-primary hover:underline underline-offset-4"
                >
                  {user ? "Go to my courses" : "Sign in"}
                </Link>
              </div>

              <div className="flex flex-col divide-y divide-outline-variant border-y border-outline-variant">
                {courses.map((course) => (
                  <article
                    key={course.id}
                    className="py-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
                  >
                    <Link
                      href={`/courses/${course.slug}`}
                      className="md:col-span-4 block aspect-video w-full bg-surface-container-low overflow-hidden rounded-md border border-outline-variant"
                    >
                      <img
                        src={course.imageUrl}
                        alt={course.title}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="md:col-span-5 flex flex-col gap-2">
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {course.category} · {course.level} · {course.lessonCountLabel}
                      </p>
                      <Link href={`/courses/${course.slug}`} className="hover:text-primary">
                        <h3 className="font-headline text-headline-sm text-on-surface text-balance">
                          {course.title}
                        </h3>
                      </Link>
                      <p className="font-body text-body-md text-on-surface-variant text-pretty">
                        {course.description}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        Taught by {course.instructor.name}
                      </p>
                    </div>
                    <div className="md:col-span-3 flex md:flex-col md:items-end items-center justify-between gap-3">
                      <span className="font-title text-title-lg text-on-surface tabular-nums">
                        {formatPrice(course.priceCents)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            addToCart({
                              itemType: "COURSE",
                              slug: course.slug,
                              title: course.title,
                              subtitle: course.lessonCountLabel,
                              priceCents: course.priceCents,
                              imageUrl: course.imageUrl,
                            })
                          }
                          aria-label={`Add ${course.title} to cart`}
                          className="px-3 py-2 rounded text-on-surface border border-outline hover:bg-surface-container-low font-label text-label-md cursor-pointer"
                        >
                          Add to cart
                        </button>
                        <Link
                          href={`/courses/${course.slug}`}
                          className="inline-flex items-center justify-center px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change"
                        >
                          View course
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        );
      case "products":
        if (products.length === 0) return null;
        return (
          <section id="products" className={`${bg} border-b border-outline-variant`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
                <div className="flex flex-col gap-2">
                  <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
                    {text(data.heading)}
                  </h2>
                  <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                    {text(data.subheading)}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="Digital product categories"
                  className="inline-flex flex-wrap items-center gap-1 border-b border-outline-variant"
                >
                  {(
                    [
                      { id: "ALL", label: "All" },
                      { id: "TEMPLATE", label: "Templates" },
                      { id: "PROMPT_LIBRARY", label: "Prompts" },
                      { id: "BUNDLE", label: "Bundles" },
                    ] as const
                  ).map((tab) => {
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        role="tab"
                        type="button"
                        aria-selected={selected}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3 py-2 -mb-px border-b-2 font-label text-label-lg transition-colors duration-state-change ease-state-change cursor-pointer ${
                          selected
                            ? "border-primary text-on-surface"
                            : "border-transparent text-on-surface-variant hover:text-on-surface"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {filteredProducts.map((product) => {
                  const detailHref = getProductHref(product);
                  const isBundle = product.kind === "BUNDLE";
                  return (
                    <article
                      key={product.id}
                      className="h-full flex flex-col justify-between bg-surface-container-lowest border border-outline-variant rounded-lg p-6 hover:border-outline transition-colors duration-state-change ease-state-change"
                    >
                      <div className="flex flex-col gap-3">
                        <p
                          className={`font-label text-label-md ${
                            isBundle ? "text-tertiary" : "text-on-surface-variant"
                          }`}
                        >
                          {product.badge}
                        </p>

                        <header className="flex flex-col gap-1">
                          <Link href={detailHref} className="hover:text-primary">
                            <h3 className="font-title text-title-lg text-on-surface">
                              {product.title}
                            </h3>
                          </Link>
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {product.subtitle}
                          </p>
                        </header>

                        <p className="font-body text-body-md text-on-surface-variant text-pretty">
                          {product.description}
                        </p>
                      </div>

                      <footer className="mt-6 pt-4 border-t border-outline-variant flex items-center justify-between gap-3">
                        <div className="flex items-baseline gap-2">
                          <span className="font-title text-title-lg text-on-surface tabular-nums">
                            {formatPrice(product.priceCents)}
                          </span>
                          {product.compareAtCents && (
                            <span className="font-body text-body-sm text-on-surface-variant line-through tabular-nums">
                              {formatPrice(product.compareAtCents)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            href={detailHref}
                            className="px-2.5 py-2 rounded font-label text-label-md text-on-surface-variant hover:text-on-surface"
                          >
                            Details
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              addToCart({
                                itemType: "PRODUCT",
                                slug: product.slug,
                                title: product.title,
                                subtitle: product.subtitle,
                                priceCents: product.priceCents,
                                licenseTier: "Solo",
                                imageUrl: product.imageUrl,
                              })
                            }
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change cursor-pointer"
                          >
                            <span>{getProductButtonLabel(product.kind)}</span>
                          </button>
                        </div>
                      </footer>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        );
      case "webinars":
        if (webinars.length === 0) return null;
        return (
          <section id="webinars" className={`${bg} border-b border-outline-variant`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                <div className="flex flex-col gap-2">
                  <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
                    {text(data.heading)}
                  </h2>
                  <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
                    {text(data.subheading)}
                  </p>
                </div>
              </div>


              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                {webinars.map((webinar) => {
                  const seatsLeft = Math.max(0, webinar.seatsTotal - webinar.seatsBooked);
                  return (
                    <article
                      key={webinar.id}
                      className="h-full flex flex-col justify-between bg-surface-container-lowest border border-outline-variant rounded-lg p-6 hover:border-outline transition-colors duration-state-change ease-state-change"
                    >
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span
                            className={`font-label text-label-md ${
                              webinar.priceCents === 0 ? "text-tertiary" : "text-on-surface-variant"
                            }`}
                          >
                            {webinar.priceCents === 0
                              ? `Free live session · ${seatsLeft} seats left`
                              : webinar.badge}
                          </span>
                          <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                            {webinar.dateLabel}
                          </span>
                        </div>

                        <header className="flex flex-col gap-1.5">
                          <Link href={`/webinars/${webinar.slug}`} className="hover:text-primary">
                            <h3 className="font-headline text-headline-sm text-on-surface text-balance">
                              {webinar.title}
                            </h3>
                          </Link>
                          <p className="font-body text-body-md text-on-surface-variant text-pretty">
                            {webinar.description}
                          </p>
                        </header>
                      </div>

                      <footer className="mt-6 pt-4 border-t border-outline-variant flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={webinar.host.avatarUrl || "/images/avatar-elena.png"}
                            alt={`${webinar.host.name} portrait`}
                            className="w-11 h-11 rounded-full object-cover border border-outline-variant"
                          />
                          <div className="flex flex-col">
                            <span className="font-title text-title-md text-on-surface">
                              {webinar.host.name}
                            </span>
                            <span className="font-body text-body-sm text-on-surface-variant">
                              {webinar.host.title || "Instructor"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-title text-title-lg text-on-surface tabular-nums">
                            {formatPrice(webinar.priceCents)}
                          </span>
                          <button
                            type="button"
                            disabled={reservingSlug === webinar.slug}
                            onClick={() => handleReserveWebinar(webinar)}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change cursor-pointer disabled:opacity-60"
                          >
                            {reservingSlug === webinar.slug ? "Reserving…" : "Reserve a seat"}
                          </button>
                        </div>
                      </footer>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        );
      case "text":
        return <TextBlock id={id} data={data} bg={bg} />;
      case "image":
        return <ImageBlock id={id} data={data} bg={bg} />;
      case "cta":
        return <CtaBlock id={id} data={data} />;
      case "stats":
        return <StatsBlock id={id} data={data} bg={bg} />;
      case "faq":
        return <FaqBlock id={id} data={data} bg={bg} />;
      default:
        return null;
    }
  }

  // Blocks appear in the order the Admin arranged them in the Page Builder;
  // background shades alternate down the page whatever the order.
  const visibleSections = homepage.sections.filter((section) => section.visible);

  return (
    <>
      {visibleSections.map((section, index) => (
        <React.Fragment key={section.id}>
          {renderSection(
            section,
            index % 2 === 0 ? "bg-surface-container-lowest" : "bg-surface-container-low"
          )}
        </React.Fragment>
      ))}
    </>
  );
}
