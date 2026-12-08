import type { Metadata } from "next";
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
      <section className="border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 flex flex-col gap-4 max-w-2xl lg:max-w-7xl">
          {page.badge && (
            <p className="font-label text-label-lg text-primary">{page.badge}</p>
          )}
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">
            {page.heading}
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-2xl">
            {page.intro}
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7">
            <ContactFormClient topics={customer.contactTopics} responseTime={page.responseTime} />
          </div>

          <aside className="lg:col-span-5 flex flex-col gap-8">
            <section className="flex flex-col gap-4">
              <h2 className="font-headline text-headline-sm text-on-surface">Other ways to reach us</h2>
              <dl className="flex flex-col gap-3 font-body text-body-md">
                {branding.contactEmail && (
                  <div className="flex flex-col">
                    <dt className="text-on-surface-variant text-body-sm">Email</dt>
                    <dd>
                      <a href={`mailto:${branding.contactEmail}`} className="text-on-surface hover:text-primary underline-offset-4 hover:underline">
                        {branding.contactEmail}
                      </a>
                    </dd>
                  </div>
                )}
                {waHref && (
                  <div className="flex flex-col">
                    <dt className="text-on-surface-variant text-body-sm">WhatsApp</dt>
                    <dd>
                      <a href={waHref} target="_blank" rel="noopener noreferrer" className="text-on-surface hover:text-primary underline-offset-4 hover:underline tabular-nums">
                        {branding.whatsappNumber}
                      </a>
                    </dd>
                  </div>
                )}
                {page.responseTime && (
                  <div className="flex flex-col">
                    <dt className="text-on-surface-variant text-body-sm">Usual reply time</dt>
                    <dd className="text-on-surface">{page.responseTime}</dd>
                  </div>
                )}
              </dl>

              {socials.length > 0 && (
                <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
                  {socials.map((social) => (
                    <li key={social.key}>
                      <a
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${branding.siteName} on ${SOCIAL_LABELS[social.key]}`}
                        className="inline-flex items-center gap-2 font-body text-body-md text-on-surface-variant hover:text-on-surface transition-colors duration-state-change ease-state-change"
                      >
                        <SocialIcon name={social.key} className="w-4 h-4" />
                        <span>{SOCIAL_LABELS[social.key]}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {page.faqs.length > 0 && (
              <section className="flex flex-col gap-4 pt-6 border-t border-outline-variant">
                <h2 className="font-headline text-headline-sm text-on-surface">Common questions</h2>
                <div className="flex flex-col gap-5">
                  {page.faqs.map((faq, index) => (
                    <div key={`${faq.question}-${index}`} className="flex flex-col gap-1">
                      <h3 className="font-title text-title-md text-on-surface">{faq.question}</h3>
                      <p className="font-body text-body-md text-on-surface-variant text-pretty">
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
