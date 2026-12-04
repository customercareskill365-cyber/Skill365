import React from "react";
import Link from "next/link";
import type { NavLink } from "@/lib/site-settings-schema";

/** Renders an Admin-defined menu link: internal links use Next.js routing. */
export function NavItemLink({
  link,
  className,
  onClick,
  children,
}: {
  link: NavLink;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  const external = /^(https?:|mailto:|tel:)/i.test(link.href);
  if (external || link.newTab) {
    return (
      <a
        href={link.href}
        className={className}
        onClick={onClick}
        {...(link.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={link.href} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}

export function isActiveLink(pathname: string, href: string): boolean {
  if (href.includes("#")) return false;
  return pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
}
