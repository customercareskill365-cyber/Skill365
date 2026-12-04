"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ItemType, UserRole } from "@prisma/client";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";

interface OrderItemRecord {
  id: string;
  itemType: ItemType;
  itemSlug: string;
  title: string;
  licenseTier: string | null;
  priceCents: number;
}

interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalCents: number;
  cardLast4: string;
  status: string;
  createdAt: string;
  items: OrderItemRecord[];
}

interface AccountResponse {
  user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    title: string | null;
    avatarUrl: string | null;
    studyStreak: number;
    createdAt: string;
  };
  orders: OrderRecord[];
}

function getItemHref(item: OrderItemRecord): string {
  if (item.itemType === "COURSE") return `/courses/${item.itemSlug}`;
  if (item.itemType === "WEBINAR") return `/webinars/${item.itemSlug}`;
  if (item.itemSlug.includes("prompt") || item.itemSlug.includes("synthesis")) {
    return `/products/prompts/${item.itemSlug}`;
  }
  if (item.itemSlug.includes("bundle") || item.itemSlug.includes("toolkit")) {
    return `/products/bundles/${item.itemSlug}`;
  }
  return `/products/templates/${item.itemSlug}`;
}

function getPortalMeta(role: UserRole): {
  href: string;
  label: string;
  icon: string;
  badge: string;
} {
  if (role === "ADMIN") {
    return {
      href: "/admin",
      label: "Open Admin Portal",
      icon: "admin_panel_settings",
      badge: "Platform Admin",
    };
  }
  if (role === "TRAINER") {
    return {
      href: "/trainer",
      label: "Open Trainer Studio",
      icon: "co_present",
      badge: "Trainer Account",
    };
  }
  return {
    href: "/dashboard",
    label: "Open Learning Dashboard",
    icon: "space_dashboard",
    badge: "Learner Account",
  };
}

export default function AccountPage() {
  const router = useRouter();
  const { user, authLoading, refreshUser, signOut, showToast } = useApp();

  const [loading, setLoading] = useState(true);
  const [account, setAccount] = useState<AccountResponse | null>(null);

  // Profile form state
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordFeedback, setPasswordFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/signin");
      return;
    }

    let cancelled = false;
    fetch("/api/account", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/signin");
          return null;
        }
        if (!res.ok) return null;
        return (await res.json()) as AccountResponse;
      })
      .then((json) => {
        if (cancelled || !json) return;
        setAccount(json);
        setName(json.user.name);
        setTitle(json.user.title || "");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, router]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setProfileFeedback(null);
    setSavingProfile(true);

    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          title: title.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        user?: AccountResponse["user"];
      };
      if (!res.ok || !data.user) {
        setProfileError(data.error || "Unable to save profile changes");
        return;
      }

      setAccount((prev) => (prev ? { ...prev, user: data.user! } : prev));
      await refreshUser();
      setProfileFeedback("Profile settings updated.");
      showToast("Profile updated");
    } catch {
      setProfileError("Network error while saving profile settings");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordFeedback(null);

    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setPasswordError(data.error || "Unable to update password");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback("Password updated successfully.");
      showToast("Password updated");
    } catch {
      setPasswordError("Network error while updating password");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.push("/");
  }

  if (authLoading || loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <div className="animate-pulse flex flex-col gap-6">
          <div className="h-10 w-64 bg-surface-container rounded" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-72 bg-surface-container rounded-lg" />
            <div className="h-72 bg-surface-container rounded-lg" />
          </div>
          <div className="h-60 bg-surface-container rounded-lg" />
        </div>
      </div>
    );
  }

  if (!account) return null;

  const portal = getPortalMeta(account.user.role);
  const totalSpentCents = account.orders.reduce((sum, o) => sum + o.totalCents, 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 flex flex-col gap-8 w-full">
      {/* Header + Quick Portal Switch & Sign Out */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col gap-2">
          <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low text-primary border border-outline-variant">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {portal.icon}
            </span>
            <span className="font-label text-label-md">{portal.badge}</span>
          </span>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
            Account &amp; Order History
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Manage your profile details, security credentials, portal access, and itemized purchase receipts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href={portal.href}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {portal.icon}
            </span>
            <span>{portal.label}</span>
          </Link>

          {account.user.role === "ADMIN" && (
            <>
              <Link
                href="/trainer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded bg-surface-container-low text-primary border border-outline-variant hover:border-primary font-label text-label-md"
              >
                Trainer Studio
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded bg-surface-container-low text-primary border border-outline-variant hover:border-primary font-label text-label-md"
              >
                Learning Dashboard
              </Link>
            </>
          )}

          {account.user.role === "TRAINER" && (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded bg-surface-container-low text-primary border border-outline-variant hover:border-primary font-label text-label-md"
            >
              Learning Dashboard
            </Link>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-surface-container-lowest text-error border border-outline-variant hover:bg-error-container hover:text-on-error-container hover:border-error/40 font-label text-label-md transition-colors duration-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {/* Profile Settings & Password Update Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Profile Settings Form */}
        <section className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-outline-variant">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Profile Settings
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Update how your name and title appear on certificates and Q&amp;A threads.
              </p>
            </div>
            <span className="font-mono text-mono-md text-primary uppercase">
              {account.user.role}
            </span>
          </div>

          {profileError && (
            <div
              role="alert"
              className="p-3 rounded bg-error-container text-on-error-container font-body text-body-sm"
            >
              {profileError}
            </div>
          )}

          {profileFeedback && (
            <div
              role="status"
              className="p-3 rounded bg-surface-container-low border border-primary text-primary font-body text-body-sm flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check_circle
              </span>
              <span>{profileFeedback}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="account-email" className="font-label text-label-md text-on-surface">
                Account Email
              </label>
              <input
                id="account-email"
                type="email"
                value={account.user.email}
                readOnly
                disabled
                className="w-full rounded border-outline-variant bg-surface-container-low text-on-surface-variant font-mono text-mono-md cursor-not-allowed"
              />
              <span className="font-body text-body-sm text-on-surface-variant">
                Used for sign-in, order receipts, and certificate verification.
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="account-name" className="font-label text-label-md text-on-surface">
                Full Name
              </label>
              <input
                id="account-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Taylor"
                className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="account-title" className="font-label text-label-md text-on-surface">
                Role / Title
              </label>
              <input
                id="account-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Product Operations Lead"
                className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  save
                </span>
                {savingProfile ? "Saving Profile..." : "Save Profile"}
              </button>
            </div>
          </form>
        </section>

        {/* Password Update Form */}
        <section className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline-variant">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Password Update
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Minimum 6 characters required.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              className="inline-flex items-center gap-1 text-primary font-label text-label-sm hover:underline cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {showPasswords ? "visibility_off" : "visibility"}
              </span>
              {showPasswords ? "Hide" : "Show"}
            </button>
          </div>

          {passwordError && (
            <div
              role="alert"
              className="p-3 rounded bg-error-container text-on-error-container font-body text-body-sm"
            >
              {passwordError}
            </div>
          )}

          {passwordFeedback && (
            <div
              role="status"
              className="p-3 rounded bg-surface-container-low border border-primary text-primary font-body text-body-sm flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check_circle
              </span>
              <span>{passwordFeedback}</span>
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="account-current-password"
                className="font-label text-label-md text-on-surface"
              >
                Current Password
              </label>
              <input
                id="account-current-password"
                type={showPasswords ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="account-new-password"
                className="font-label text-label-md text-on-surface"
              >
                New Password
              </label>
              <input
                id="account-new-password"
                type={showPasswords ? "text" : "password"}
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="account-confirm-password"
                className="font-label text-label-md text-on-surface"
              >
                Confirm New Password
              </label>
              <input
                id="account-confirm-password"
                type={showPasswords ? "text" : "password"}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-surface-container-low text-primary border border-outline-variant hover:border-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                lock_reset
              </span>
              {savingPassword ? "Updating Password..." : "Update Password"}
            </button>
          </form>
        </section>
      </div>

      {/* Order History & Itemized Receipts */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline-variant">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-md text-on-surface">
              Order History &amp; Itemized Receipts
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Complete record of your Skill 365 courses, digital products, and webinar tickets.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums">
              {account.orders.length} {account.orders.length === 1 ? "Order" : "Orders"}
            </span>
            <span className="px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant font-mono text-mono-md text-primary tabular-nums">
              Total: {formatPrice(totalSpentCents, true)}
            </span>
          </div>
        </div>

        {account.orders.length === 0 ? (
          <div className="p-8 rounded-md bg-surface-container-low border border-outline-variant text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[32px] text-primary" aria-hidden="true">
              receipt_long
            </span>
            <p className="font-title text-title-md text-on-surface">No orders yet</p>
            <p className="font-body text-body-md text-on-surface-variant max-w-md">
              When you enroll in a course, unlock a digital product, or reserve a paid webinar seat, your itemized receipt will appear here.
            </p>
            <Link
              href="/"
              className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md"
            >
              Explore Catalog
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {account.orders.map((order) => (
              <article
                key={order.id}
                className="border border-outline-variant rounded-lg overflow-hidden"
              >
                <div className="px-5 py-4 bg-surface-container-low border-b border-outline-variant flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-mono-md font-semibold text-primary">
                      {order.orderNumber}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-primary">
                      {order.status}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {new Date(order.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                      Card •••• {order.cardLast4}
                    </span>
                    <span className="font-title text-title-md text-on-surface tabular-nums">
                      {formatPrice(order.totalCents, true)}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto bg-surface-container-lowest">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-outline-variant text-on-surface-variant font-label text-label-sm uppercase">
                        <th className="py-2.5 px-5">Item</th>
                        <th className="py-2.5 px-4">Type</th>
                        <th className="py-2.5 px-4">License</th>
                        <th className="py-2.5 px-5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant font-body text-body-md">
                      {order.items.map((item) => (
                        <tr key={item.id} className="hover:bg-surface-container-low/50">
                          <td className="py-3 px-5">
                            {item.itemSlug === "prompt-and-template-addon-pack" ? (
                              <span className="font-title text-title-md text-on-surface">
                                {item.title}
                              </span>
                            ) : (
                              <Link
                                href={getItemHref(item)}
                                className="font-title text-title-md text-on-surface hover:text-primary hover:underline"
                              >
                                {item.title}
                              </Link>
                            )}
                          </td>
                          <td className="py-3 px-4 font-label text-label-sm text-primary uppercase">
                            {item.itemType}
                          </td>
                          <td className="py-3 px-4 text-body-sm text-on-surface-variant">
                            {item.licenseTier || "Standard"}
                          </td>
                          <td className="py-3 px-5 text-right font-mono text-mono-md text-on-surface tabular-nums">
                            {formatPrice(item.priceCents, true)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
