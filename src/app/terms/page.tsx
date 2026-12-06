import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { getSiteSettings } from "@/lib/site-settings";

export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getSiteSettings();
  return { title: `Terms of Service — ${branding.siteName}` };
}

export default async function TermsPage() {
  const { branding } = await getSiteSettings();
  const name = branding.siteName;
  const email = branding.contactEmail;
  return (
    <LegalPage title="Terms of Service" updated="December 7, 2026">
      <p>By using {name}, you agree to these terms.</p>
      <h2>Your account</h2>
      <ul>
        <li>Keep your sign-in details safe. You are responsible for activity on your account.</li>
        <li>Give accurate information when you sign up.</li>
        <li>We may suspend accounts that misuse the service or break these terms.</li>
      </ul>
      <h2>Courses and digital products</h2>
      <ul>
        <li>
          Courses, videos, templates and prompt libraries are for your own learning and use. Please
          don&rsquo;t copy, resell or share them publicly.
        </li>
        <li>All content remains the property of {name} or its trainers.</li>
      </ul>
      <h2>Acceptable use</h2>
      <p>
        Don&rsquo;t use the service for anything illegal, try to break or overload it, or post
        abusive content in questions or messages.
      </p>
      <h2>No guarantees</h2>
      <p>
        We work hard to keep the service running and accurate, but it is provided &ldquo;as
        is&rdquo; and we can&rsquo;t promise it will always be available or error-free.
      </p>
      <h2>Changes</h2>
      <p>We may update these terms. The date at the top of this page shows the latest version.</p>
      <h2>Contact</h2>
      <p>
        Questions? Email {email ? <a href={`mailto:${email}`}>{email}</a> : "us through the Contact page"}.
      </p>
    </LegalPage>
  );
}
