"use client";

import React from "react";
import Link from "next/link";

/** Safely read a text value from a Page Builder block. */
export function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Safely read a list of rows (stats, questions...) from a Page Builder block. */
export function asList(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter((row): row is Record<string, unknown> => typeof row === "object" && row !== null)
    : [];
}

function SmartLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (/^(https?:|mailto:|tel:)/i.test(href)) {
    const external = /^https?:/i.test(href);
    return (
      <a
        href={href}
        className={className}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </a>
    );
  }
  if (href.startsWith("#")) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

type BlockProps = { id: string; data: Record<string, unknown>; bg?: string };

export function TextBlock({ id, data, bg }: BlockProps) {
  const centered = data.align === "center";
  const paragraphs = text(data.body)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <section id={id} className={`${bg} border-b border-outline-variant`}>
      <div
        className={`max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col gap-4 ${
          centered ? "text-center items-center" : ""
        }`}
      >
        {text(data.heading) && (
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
            {text(data.heading)}
          </h2>
        )}
        {paragraphs.map((p, index) => (
          <p
            key={index}
            className="font-body text-body-lg text-on-surface-variant text-pretty whitespace-pre-line"
          >
            {p}
          </p>
        ))}
      </div>
    </section>
  );
}

export function ImageBlock({ id, data, bg }: BlockProps) {
  const src = text(data.imageUrl);
  if (!src) return null;
  const img = (
    <img
      src={src}
      alt={text(data.alt)}
      className="w-full max-h-[560px] object-cover rounded-xl border border-outline-variant"
    />
  );
  return (
    <section id={id} className={`${bg} border-b border-outline-variant`}>
      <figure className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-3">
        {text(data.linkHref) ? <SmartLink href={text(data.linkHref)}>{img}</SmartLink> : img}
        {text(data.caption) && (
          <figcaption className="font-body text-body-md text-on-surface-variant text-center">
            {text(data.caption)}
          </figcaption>
        )}
      </figure>
    </section>
  );
}

export function CtaBlock({ id, data }: BlockProps) {
  const style = text(data.style);
  const tone =
    style === "accent"
      ? "bg-tertiary-container text-on-tertiary-container"
      : style === "neutral"
      ? "bg-surface-container-high text-on-surface border-b border-outline-variant"
      : "bg-primary text-on-primary";
  const button =
    style === "neutral"
      ? "bg-primary text-on-primary hover:bg-primary-container"
      : "bg-surface-container-lowest text-primary hover:bg-surface-container-low";
  return (
    <section id={id} className={tone}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col gap-2 max-w-2xl">
          {text(data.heading) && (
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-balance">
              {text(data.heading)}
            </h2>
          )}
          {text(data.body) && (
            <p className="font-body text-body-lg opacity-90 text-pretty">{text(data.body)}</p>
          )}
        </div>
        {text(data.buttonLabel) && text(data.buttonHref) && (
          <SmartLink
            href={text(data.buttonHref)}
            className={`shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded font-label text-label-lg transition-colors duration-state-change ${button}`}
          >
            {text(data.buttonLabel)}
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </SmartLink>
        )}
      </div>
    </section>
  );
}

export function StatsBlock({ id, data, bg }: BlockProps) {
  const items = asList(data.items);
  if (items.length === 0) return null;
  return (
    <section id={id} className={`${bg} border-b border-outline-variant`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col gap-8">
        {text(data.heading) && (
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-center text-balance">
            {text(data.heading)}
          </h2>
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-4">
          {items.map((item, index) => (
            <div
              key={index}
              className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col items-center gap-1 text-center shadow-sm"
            >
              <span className="font-headline text-headline-md text-primary tabular-nums">
                {text(item.value)}
              </span>
              <span className="font-body text-body-md text-on-surface-variant">{text(item.label)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FaqBlock({ id, data, bg }: BlockProps) {
  const items = asList(data.items).filter((item) => text(item.question));
  if (items.length === 0) return null;
  return (
    <section id={id} className={`${bg} border-b border-outline-variant`}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col gap-6">
        {text(data.heading) && (
          <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
            {text(data.heading)}
          </h2>
        )}
        <div className="flex flex-col gap-3">
          {items.map((item, index) => (
            <details
              key={index}
              className="group bg-surface-container-lowest border border-outline-variant rounded-lg p-4 open:border-primary"
            >
              <summary className="flex items-center justify-between gap-3 cursor-pointer list-none font-title text-title-md text-on-surface">
                {text(item.question)}
                <span
                  className="material-symbols-outlined text-[20px] text-primary transition-transform group-open:rotate-180"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </summary>
              <p className="mt-3 font-body text-body-md text-on-surface-variant text-pretty whitespace-pre-line">
                {text(item.answer)}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
