"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { useSiteSettings } from "@/components/providers/SiteSettingsProvider";
import { Icon } from "@/components/ui/Icon";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { user, cart, setCartOpen } = useApp();
  const { customer } = useSiteSettings();

  if (!customer.showMobileBottomNav) return null;
  if (pathname === "/signin" || pathname.startsWith("/preview/")) return null;

  const workspaceHref =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "TRAINER"
      ? "/trainer"
      : "/dashboard";

  return (
    <nav
      aria-label="Mobile PWA navigation"
      className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface-container-lowest border-t border-outline-variant px-2 py-1.5"
    >
      <div className="grid grid-cols-5 items-center gap-1">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center py-1 rounded ${
            pathname === "/" ? "text-primary" : "text-on-surface-variant"
          }`}
        >
          <Icon name="home" className="text-[20px]" />
          <span className="font-label text-[10px]">Home</span>
        </Link>

        <Link
          href="/#courses"
          className="flex flex-col items-center justify-center py-1 rounded text-on-surface-variant"
        >
          <Icon name="menu_book" className="text-[20px]" />
          <span className="font-label text-[10px]">Catalog</span>
        </Link>

        {user ? (
          <Link
            href={workspaceHref}
            className={`flex flex-col items-center justify-center py-1 rounded ${
              pathname.startsWith("/dashboard") ||
              pathname.startsWith("/trainer") ||
              pathname.startsWith("/admin")
                ? "text-primary"
                : "text-on-surface-variant"
            }`}
          >
            <Icon
              name={user.role === "ADMIN" ? "admin_panel_settings" : user.role === "TRAINER" ? "co_present" : "play_circle"}
              className="text-[20px]"
            />
            <span className="font-label text-[10px]">
              {user.role === "ADMIN" ? "Admin" : user.role === "TRAINER" ? "Trainer" : "My learning"}
            </span>
          </Link>
        ) : (
          // Visitors already have Sign in on the right, so this slot shows templates instead.
          <Link
            href="/#products"
            className="flex flex-col items-center justify-center py-1 rounded text-on-surface-variant"
          >
            <Icon name="inventory_2" className="text-[20px]" />
            <span className="font-label text-[10px]">Templates</span>
          </Link>
        )}

        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex flex-col items-center justify-center py-1 rounded text-on-surface-variant cursor-pointer"
        >
          <Icon name="shopping_cart" className="text-[20px]" />
          {cart.length > 0 && (
            <span className="absolute top-0.5 right-3 min-w-[16px] h-4 px-1 rounded-full bg-primary text-on-primary font-label text-[10px] leading-4 text-center tabular-nums">
              {cart.length}
            </span>
          )}
          <span className="font-label text-[10px]">Cart</span>
        </button>

        <Link
          href={user ? "/account" : "/signin"}
          className={`flex flex-col items-center justify-center py-1 rounded ${
            pathname === "/account" || pathname.startsWith("/account/")
              ? "text-primary"
              : "text-on-surface-variant"
          }`}
        >
          <Icon name={user ? "verified_user" : "login"} className="text-[20px]" />
          <span className="font-label text-[10px]">{user ? "Account" : "Sign in"}</span>
        </Link>
      </div>
    </nav>
  );
}
