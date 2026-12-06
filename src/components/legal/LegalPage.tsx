import React from "react";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-surface">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 flex flex-col gap-5 font-body text-body-md text-on-surface-variant [&_h2]:font-headline [&_h2]:text-headline-sm [&_h2]:text-on-surface [&_h2]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5 [&_a]:text-primary [&_a]:underline">
        <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">{title}</h1>
        <p className="font-label text-label-md">Last updated: {updated}</p>
        {children}
      </article>
    </div>
  );
}
