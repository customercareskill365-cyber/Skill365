import type { Metadata } from "next";
import Link from "next/link";
import { ContactFormClient } from "@/components/contact/ContactFormClient";
import { getSiteSettings } from "@/lib/site-settings";
import { getSocialLinks, SOCIAL_LABELS, SocialIcon, whatsappHref } from "@/components/brand/SocialIcons";

export async function generateMetadata(): Promise<Metadata> {
  const { branding, customer } = await getSiteSettings();
  return {
    title: `Contact — ${branding.siteName}`,
    description: customer.contactPage.intro,
  };
}

export default async function ContactPage() {
  const { branding, customer } = await getSiteSettings();
  const page = customer.contactPage;
  const waHref = whatsappHref(branding.whatsappNumber);
  const socials = getSocialLinks(branding).filter(
    (s) => s.key !== "whatsapp" && s.key !== "email"
  );

  return (
    <div className="bg-surface">
      {/* Page Hero */}
      <section className="bg-surface-container-lowest border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 flex flex-col gap-5">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 font-label text-label-md text-on-surface-variant"
          >
            <Link
              href="/"
              className="hover:text-primary transition-colors duration-state-change ease-state-change"
            >
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-on-surface" aria-current="page">
              Contact
            </span>
          </nav>

          <div className="flex flex-col gap-4 max-w-2xl">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low text-primary border border-outline-variant">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  support_agent
                </span>
                <span className="font-label text-label-md">{page.badge}</span>
              </span>
            </div>

            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
              {page.heading}
            </h1>

            <p className="font-body text-body-lg text-on-surface-variant text-pretty">
              {page.intro}
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Contact Form */}
          <div className="lg:col-span-7">
            <ContactFormClient topics={customer.contactTopics} />
          </div>

          {/* Right Column: Direct Channels & Quick Answers */}
          <aside className="lg:col-span-5 flex flex-col gap-6">
            {/* Direct Channels Card */}
            <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-outline-variant">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Direct Channels
                </h2>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant font-label text-label-sm text-primary">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    schedule
                  </span>
                  {page.responseTime}
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {branding.contactEmail && (
                <a
                  href={`mailto:${branding.contactEmail}`}
                  className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant hover:border-primary flex items-center justify-between gap-3 transition-colors duration-state-change ease-state-change"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface-container-lowest border border-outline-variant text-primary shrink-0">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        mail
                      </span>
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-label text-label-sm text-on-surface-variant">
                        Email Support
                      </span>
                      <span className="font-title text-title-md text-on-surface truncate">
                        {branding.contactEmail}
                      </span>
                    </div>
                  </div>
                  <span
                    className="material-symbols-outlined text-[18px] text-primary shrink-0"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </a>
                )}

                {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3.5 rounded-md bg-surface-container-low border border-outline-variant hover:border-primary flex items-center justify-between gap-3 transition-colors duration-state-change ease-state-change"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface-container-lowest border border-outline-variant text-primary shrink-0">
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.8 14.12c-.24.68-1.41 1.3-1.95 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38h.58c.19 0 .44-.07.69.52.25.6.85 2.08.93 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.31.4-.45.54-.15.15-.3.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.08.13.08.73-.16 1.41z" />
                      </svg>
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-label text-label-sm text-on-surface-variant">
                        WhatsApp
                      </span>
                      <span className="font-mono text-mono-md text-on-surface truncate">
                        {branding.whatsappNumber}
                      </span>
                    </div>
                  </div>
                  <span
                    className="material-symbols-outlined text-[18px] text-primary shrink-0"
                    aria-hidden="true"
                  >
                    open_in_new
                  </span>
                </a>
                )}
              </div>

              {socials.length > 0 && (
              <div className="flex flex-col gap-2.5 pt-2 border-t border-outline-variant">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Social Channels
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {socials.map((social) => (
                    <a
                      key={social.key}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${branding.siteName} on ${SOCIAL_LABELS[social.key]}`}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded bg-surface-container-low border border-outline-variant text-on-surface hover:border-primary hover:text-primary transition-colors duration-state-change ease-state-change"
                    >
                      <SocialIcon name={social.key} className="w-4 h-4 text-primary" />
                      <span className="font-label text-label-md">{SOCIAL_LABELS[social.key]}</span>
                    </a>
                  ))}
                </div>
              </div>
              )}

              <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-primary shrink-0" aria-hidden="true">
                  bolt
                </span>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Typical reply time: <strong className="text-on-surface">{page.responseTime}</strong> (Monday–Friday).
                </p>
              </div>
            </section>

            {/* Quick Answers Card */}
            {page.faqs.length > 0 && (
            <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 pb-3 border-b border-outline-variant">
                <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                  help
                </span>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Quick Answers
                </h2>
              </div>

              <div className="flex flex-col gap-4">
                {page.faqs.map((faq, index) => (
                  <div
                    key={`${faq.question}-${index}`}
                    className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1.5"
                  >
                    <h3 className="font-title text-title-md text-on-surface">
                      {faq.question}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}
