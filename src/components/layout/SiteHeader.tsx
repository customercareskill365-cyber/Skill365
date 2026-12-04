"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { RabbitMascot } from "@/components/mascot/RabbitMascot";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, theme, toggleTheme, cart, setCartOpen, signOut } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [menuOpen]);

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
    <header
      ref={headerRef}
      className="no-print sticky top-0 z-30 bg-surface-container-lowest border-b border-outline-variant"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 xl:px-8 h-16 flex items-center justify-between gap-2 sm:gap-3 xl:gap-4">
        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2 sm:gap-2.5 shrink-0 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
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
          <RabbitMascot />
        </div>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 whitespace-nowrap"
        >
          <Link
            href="/#courses"
            className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
          >
            Courses
          </Link>
          <Link
            href="/#products"
            className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
          >
            Digital Products
          </Link>
          <Link
            href="/#webinars"
            className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change ease-state-change whitespace-nowrap"
          >
            Live Webinars
          </Link>
          <Link
            href="/contact"
            className={`font-label text-label-lg transition-colors duration-state-change ease-state-change whitespace-nowrap ${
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
              className={`font-label text-label-lg transition-colors duration-state-change ease-state-change whitespace-nowrap ${
                pathname.startsWith(workspaceHref)
                  ? "text-primary underline underline-offset-4"
                  : "text-primary hover:underline underline-offset-4"
              }`}
            >
              {workspaceLabel}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Light Mode" : "Dark Mode"}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container-low hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change cursor-pointer"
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
            className="relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container-low hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change cursor-pointer"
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
                href="/account"
                title="Account & Orders"
                className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary transition-colors duration-state-change ease-state-change"
              >
                <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                  {user.role === "ADMIN"
                    ? "admin_panel_settings"
                    : user.role === "TRAINER"
                    ? "co_present"
                    : "person"}
                </span>
                <span className="font-label text-label-md max-w-[96px] xl:max-w-[120px] truncate">
                  {user.name.split(" ")[0]}
                </span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  setMenuOpen(false);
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

          <button
            type="button"
            data-testid="mobile-menu-button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="header-mobile-menu"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex lg:hidden items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container-low hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {menuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="header-mobile-menu"
          data-testid="mobile-menu-panel"
          className="lg:hidden absolute top-full inset-x-0 z-30 bg-surface-container-lowest border-b border-outline-variant shadow-lg max-h-[calc(100vh-4rem)] overflow-y-auto"
        >
          <nav
            aria-label="Mobile and tablet navigation"
            className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-1"
          >
            <Link
              href="/#courses"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary transition-colors duration-state-change ease-state-change"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                menu_book
              </span>
              <span>Courses</span>
            </Link>
            <Link
              href="/#products"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary transition-colors duration-state-change ease-state-change"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                inventory_2
              </span>
              <span>Digital Products</span>
            </Link>
            <Link
              href="/#webinars"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary transition-colors duration-state-change ease-state-change"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                video_camera_front
              </span>
              <span>Live Webinars</span>
            </Link>
            <Link
              href="/contact"
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                pathname === "/contact"
                  ? "bg-surface-container-low text-primary"
                  : "text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                mail
              </span>
              <span>Contact</span>
            </Link>

            {user ? (
              <>
                <div className="my-1.5 border-t border-outline-variant" />
                <Link
                  href={workspaceHref}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                    pathname.startsWith(workspaceHref)
                      ? "bg-surface-container-low text-primary"
                      : "text-primary hover:bg-surface-container-low"
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    space_dashboard
                  </span>
                  <span>{workspaceLabel}</span>
                </Link>
                <Link
                  href="/account"
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                    pathname === "/account" || pathname.startsWith("/account/")
                      ? "bg-surface-container-low text-primary"
                      : "text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    verified_user
                  </span>
                  <span>Account &amp; Orders</span>
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    setMenuOpen(false);
                    await signOut();
                    router.push("/");
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg text-error hover:bg-error-container hover:text-on-error-container transition-colors duration-state-change ease-state-change cursor-pointer text-left"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    logout
                  </span>
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <div className="my-1.5 border-t border-outline-variant" />
                <Link
                  href="/signin"
                  onClick={() => setMenuOpen(false)}
                  className="mt-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change ease-state-change"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    login
                  </span>
                  <span>Sign In</span>
                </Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
