"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, theme, toggleTheme, cart, setCartOpen, signOut } = useApp();

  const workspaceHref =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "TRAINER"
      ? "/trainer"
      : "/dashboard";

  const workspaceLabel =
    user?.role === "ADMIN"
      ? "Admin Portal"
      : user?.role === "TRAINER"
      ? "Trainer Portal"
      : "Dashboard";

  if (pathname === "/signin" || pathname.startsWith("/preview/")) return null;

  return (
    <header className="no-print sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 shrink-0 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-primary text-on-primary">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              school
            </span>
          </span>
          <span className="font-headline text-headline-sm text-on-surface whitespace-nowrap">
            Skill 365
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          <Link
            href="/#courses"
            className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change ease-state-change"
          >
            Courses
          </Link>
          <Link
            href="/#products"
            className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change ease-state-change"
          >
            Digital Products
          </Link>
          <Link
            href="/#webinars"
            className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change ease-state-change"
          >
            Live Webinars
          </Link>
          <Link
            href="/contact"
            className={`font-label text-label-lg transition-colors duration-state-change ease-state-change ${
              pathname === "/contact"
                ? "text-primary"
                : "text-on-surface-variant hover:text-primary"
            }`}
          >
            Contact
          </Link>
          {user && (
            <Link
              href={workspaceHref}
              className="font-label text-label-lg text-primary hover:underline underline-offset-4 transition-colors duration-state-change ease-state-change"
            >
              {workspaceLabel}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light Mode" : "Dark Mode"}
            className="inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container-low hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {theme === "dark" ? "light_mode" : "dark_mode"}
            </span>
          </button>

          <button
            id="cart-button"
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Shopping cart with ${cart.length} items`}
            className="relative inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container-low hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              shopping_cart
            </span>
            {cart.length > 0 && (
              <span
                role="status"
                className="absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-on-primary"
              >
                <span className="font-label text-label-sm tabular-nums">{cart.length}</span>
              </span>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href={workspaceHref}
                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary transition-colors duration-state-change ease-state-change"
              >
                <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                  {user.role === "ADMIN"
                    ? "admin_panel_settings"
                    : user.role === "TRAINER"
                    ? "co_present"
                    : "person"}
                </span>
                <span className="font-label text-label-md max-w-[120px] truncate">
                  {user.name.split(" ")[0]}
                </span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  router.push("/");
                }}
                aria-label="Sign out"
                title="Sign out"
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-error-container hover:text-on-error-container transition-colors duration-state-change ease-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  logout
                </span>
              </button>
            </div>
          ) : (
            <Link
              href="/signin"
              className="hidden sm:inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change whitespace-nowrap"
            >
              <span className="font-label text-label-lg">Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
