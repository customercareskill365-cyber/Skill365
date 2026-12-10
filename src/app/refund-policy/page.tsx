import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { getSiteSettings } from "@/lib/site-settings";

export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getSiteSettings();
  return { title: `Refund and Cancellation Policy — ${branding.siteName}` };
}

export default async function RefundPolicyPage() {
  const { branding } = await getSiteSettings();
  const name = branding.siteName;
  const email = branding.contactEmail;
  const contact = email ? <a href={`mailto:${email}`}>{email}</a> : "us through the Contact page";
  return (
    <LegalPage title="Refund and Cancellation Policy" updated="December 11, 2026">
      <p>
        Everything {name} sells is digital: recorded courses, downloadable templates and prompt
        libraries, and seats in live sessions. You get access as soon as your payment is confirmed,
        so all sales are final.
      </p>
      <h2>No refunds</h2>
      <p>
        We do not offer refunds or cancellations once a purchase is complete, including if you change
        your mind, don&rsquo;t finish a course, or miss a live session (you can watch its recording).
        Please read the course or product page, and watch the free preview lessons where there are
        any, before you buy.
      </p>
      <h2>When we will refund you</h2>
      <ul>
        <li>You were charged twice for the same order.</li>
        <li>Money left your account but the payment failed and no order was created.</li>
        <li>
          You paid but never got access to what you bought, and we can&rsquo;t fix it within 7 days
          of you telling us.
        </li>
        <li>We cancel a live session and don&rsquo;t offer a new date or a recording.</li>
      </ul>
      <p>
        In these cases, email {contact} from the email address on your account with your order number.
        Approved refunds go back to the original payment method, usually within 5 to 7 working days
        depending on your bank.
      </p>
      <h2>Contact</h2>
      <p>Questions about an order? Email {contact}.</p>
    </LegalPage>
  );
}
