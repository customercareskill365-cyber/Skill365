import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { getSiteSettings } from "@/lib/site-settings";

export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getSiteSettings();
  return { title: `Privacy Policy — ${branding.siteName}` };
}

export default async function PrivacyPage() {
  const { branding } = await getSiteSettings();
  const name = branding.siteName;
  const email = branding.contactEmail;
  return (
    <LegalPage title="Privacy Policy" updated="December 11, 2026">
      <p>
        This policy explains what information {name} collects when you use this website and app,
        and how we use it.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>Your name and email address when you create an account.</li>
        <li>
          If you choose &ldquo;Continue with Google&rdquo;: your name, email address and profile
          photo from your Google account. We do not get your Google password.
        </li>
        <li>Your learning activity, such as courses you join, lessons you finish and certificates you earn.</li>
        <li>Orders, webinar registrations and messages you send us through the Contact page.</li>
        <li>
          When you buy: your full name, phone number, city, state and background (working
          professional, student or freelancer). We use these to process and support your order and to
          understand who our learners are. We save them to your account so your next checkout is
          filled in for you.
        </li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To create and sign in to your account.</li>
        <li>To give you access to your courses, downloads and webinars, and to track your progress.</li>
        <li>To reply to your messages and support requests.</li>
      </ul>
      <h2>What we don&rsquo;t do</h2>
      <ul>
        <li>We do not sell your personal information.</li>
        <li>We do not use your Google account data for advertising.</li>
      </ul>
      <h2>Cookies</h2>
      <p>
        We use a cookie to keep you signed in. It is required for your account to work.
      </p>
      <h2>Your choices</h2>
      <p>
        You can ask us to update or delete your account and data at any time by emailing{" "}
        {email ? <a href={`mailto:${email}`}>{email}</a> : "us through the Contact page"}.
      </p>
      <h2>Changes</h2>
      <p>If we change this policy, we will update the date at the top of this page.</p>
    </LegalPage>
  );
}
