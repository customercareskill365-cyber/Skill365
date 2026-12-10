import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { getSiteSettings } from "@/lib/site-settings";

export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getSiteSettings();
  return { title: `Shipping and Delivery Policy — ${branding.siteName}` };
}

export default async function DeliveryPolicyPage() {
  const { branding } = await getSiteSettings();
  const name = branding.siteName;
  const email = branding.contactEmail;
  const contact = email ? <a href={`mailto:${email}`}>{email}</a> : "us through the Contact page";
  return (
    <LegalPage title="Shipping and Delivery Policy" updated="December 11, 2026">
      <p>
        {name} sells only digital products. Nothing is shipped to a physical address and there are
        no shipping charges.
      </p>
      <h2>How you receive your purchase</h2>
      <ul>
        <li>
          <strong>Recorded courses:</strong> open under My learning in your account as soon as your
          payment is confirmed.
        </li>
        <li>
          <strong>Templates and prompt libraries:</strong> download from your account as soon as your
          payment is confirmed.
        </li>
        <li>
          <strong>Live sessions:</strong> your seat and joining link appear in your account, and you
          can add the session to your calendar. The recording is added there after the session.
        </li>
      </ul>
      <p>Sign in with the same email address you used to buy, to see everything you bought.</p>
      <h2>If something is missing</h2>
      <p>
        If your purchase doesn&rsquo;t appear in your account within 24 hours of a confirmed payment,
        email {contact} with your order number and we will sort it out. See our{" "}
        <a href="/refund-policy">Refund and Cancellation Policy</a> for when a refund applies.
      </p>
    </LegalPage>
  );
}
