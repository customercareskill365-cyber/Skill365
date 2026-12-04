import type { Metadata } from "next";
import Link from "next/link";
import { ContactFormClient } from "@/components/contact/ContactFormClient";

export const metadata: Metadata = {
  title: "Contact — Skill 365",
  description:
    "Reach out to the Skill 365 team for course inquiries, team & bulk licenses, custom bundles, or technical support.",
};

const QUICK_ANSWERS = [
  {
    question: "How do team & bulk licenses work?",
    answer:
      "Every digital template, prompt library, and bundle includes a Team License tier for up to 10 seats. Need 15+ seats or custom invoicing? Choose Team & Bulk Licenses in the form.",
  },
  {
    question: "How can employers verify my certificate?",
    answer:
      "Completing 100% of a recorded course issues a unique credential code (S365-CERT-...) with a public verification page at /certificates/[code] ready to share or print.",
  },
  {
    question: "Where do I access purchased courses and downloads?",
    answer:
      "Prototype checkout unlocks courses, Notion templates, prompt packs, and webinar seats immediately inside your Learner Dashboard (/dashboard). Demo credentials are also available on /signin.",
  },
] as const;

export default function ContactPage() {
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
                <span className="font-label text-label-md">Get in Touch</span>
              </span>
            </div>

            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
              Contact Skill 365
            </h1>

            <p className="font-body text-body-lg text-on-surface-variant text-pretty">
              Questions about recorded courses, team licenses, custom bundles, or trainer partnerships? Reach our support and partnerships team below.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Contact Form */}
          <div className="lg:col-span-7">
            <ContactFormClient />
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
                  &lt; 24 hours
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <a
                  href="mailto:hello@skill365.edu"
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
                        hello@skill365.edu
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

                <a
                  href="https://wa.me/15550192834"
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
                        +1 (555) 019-2834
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
              </div>

              <div className="flex flex-col gap-2.5 pt-2 border-t border-outline-variant">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Social Channels
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href="https://linkedin.com/company/skill365"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Skill 365 on LinkedIn"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded bg-surface-container-low border border-outline-variant text-on-surface hover:border-primary hover:text-primary transition-colors duration-state-change ease-state-change"
                  >
                    <svg className="w-4 h-4 fill-current text-primary" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                    </svg>
                    <span className="font-label text-label-md">LinkedIn</span>
                  </a>

                  <a
                    href="https://instagram.com/skill365"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Skill 365 on Instagram"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded bg-surface-container-low border border-outline-variant text-on-surface hover:border-primary hover:text-primary transition-colors duration-state-change ease-state-change"
                  >
                    <svg className="w-4 h-4 fill-current text-primary" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
                    </svg>
                    <span className="font-label text-label-md">Instagram</span>
                  </a>

                  <a
                    href="https://facebook.com/skill365"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Skill 365 on Facebook"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded bg-surface-container-low border border-outline-variant text-on-surface hover:border-primary hover:text-primary transition-colors duration-state-change ease-state-change"
                  >
                    <svg className="w-4 h-4 fill-current text-primary" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02z" />
                    </svg>
                    <span className="font-label text-label-md">Facebook</span>
                  </a>
                </div>
              </div>

              <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-primary shrink-0" aria-hidden="true">
                  bolt
                </span>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Typical reply time: <strong className="text-on-surface">&lt; 24 hours</strong> (Monday–Friday).
                </p>
              </div>
            </section>

            {/* Quick Answers Card */}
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
                {QUICK_ANSWERS.map((faq) => (
                  <div
                    key={faq.question}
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
          </aside>
        </div>
      </section>
    </div>
  );
}
