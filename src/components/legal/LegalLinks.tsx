import Link from "next/link";

export const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/refund-policy", label: "Refunds" },
  { href: "/delivery-policy", label: "Delivery" },
] as const;

/** Privacy, Terms, Refunds and Delivery: linked from every page footer and at checkout. */
export function LegalLinks({ className = "", linkClassName = "" }: { className?: string; linkClassName?: string }) {
  return (
    <nav aria-label="Policies" className={`flex flex-wrap items-center gap-x-4 gap-y-1 ${className}`}>
      {LEGAL_LINKS.map((link) => (
        <Link key={link.href} href={link.href} className={`underline-offset-2 hover:underline ${linkClassName}`}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
