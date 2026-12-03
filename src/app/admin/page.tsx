"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserRole } from "@prisma/client";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";

interface AdminOverview {
  metrics: {
    totalRevenueCents: number;
    totalOrders: number;
    totalUsers: number;
    activeLearners: number;
    totalEnrollments: number;
    avgCompletion: number;
    certificatesIssued: number;
  };
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    totalCents: number;
    createdAt: string;
    items: Array<{ id: string; title: string; priceCents: number }>;
  }>;
  users: Array<{
    id: string;
    email: string;
    name: string;
    role: UserRole;
    title: string | null;
    isActive: boolean;
    _count: { enrollments: number; orders: number };
  }>;
  catalog: {
    courses: Array<{
      id: string;
      slug: string;
      title: string;
      category: string;
      priceCents: number;
      published: boolean;
      instructor: { name: string };
      _count: { enrollments: number };
    }>;
    products: Array<{
      id: string;
      slug: string;
      kind: string;
      title: string;
      priceCents: number;
      teamPriceCents: number | null;
      published: boolean;
      _count: { access: number };
    }>;
    webinars: Array<{
      id: string;
      slug: string;
      title: string;
      dateLabel: string;
      priceCents: number;
      published: boolean;
      host: { name: string };
      _count: { registrations: number };
    }>;
  };
}

export default function AdminPortalPage() {
  const router = useRouter();
  const { user, authLoading, showToast } = useApp();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [activeTab, setActiveTab] = useState<"analytics" | "catalog" | "users">("analytics");

  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});

  // Create new catalog product state
  const [itemTitle, setItemTitle] = useState("");
  const [itemSubtitle, setItemSubtitle] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemPrice, setItemPrice] = useState("49");
  const [itemKind, setItemKind] = useState<"TEMPLATE" | "PROMPT_LIBRARY" | "BUNDLE">("TEMPLATE");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/signin");
        return;
      }
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminOverview;
        setData(json);
        const initialPrices: Record<string, string> = {};
        json.catalog.courses.forEach((c) => {
          initialPrices[`course:${c.id}`] = String(Math.round(c.priceCents / 100));
        });
        json.catalog.products.forEach((p) => {
          initialPrices[`product:${p.id}`] = String(Math.round(p.priceCents / 100));
        });
        json.catalog.webinars.forEach((w) => {
          initialPrices[`webinar:${w.id}`] = String(Math.round(w.priceCents / 100));
        });
        setPriceInputs(initialPrices);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/signin");
      return;
    }
    loadData();
  }, [authLoading, user, router, loadData]);

  async function handleUpdateCatalog(
    type: "course" | "product" | "webinar",
    id: string,
    updates: { priceCents?: number; published?: boolean }
  ) {
    const res = await fetch(`/api/admin/catalog/${type}/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      showToast("Catalog updated");
      await loadData();
    } else {
      showToast("Unable to update catalog item");
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemType: "PRODUCT",
        kind: itemKind,
        title: itemTitle,
        subtitle: itemSubtitle,
        description: itemDesc,
        priceCents: Math.round(Number(itemPrice || 0) * 100),
      }),
    });
    if (res.ok) {
      setItemTitle("");
      setItemSubtitle("");
      setItemDesc("");
      showToast("New digital product added to catalog!");
      await loadData();
    }
  }

  async function handleUpdateUser(
    id: string,
    updates: { role?: UserRole; isActive?: boolean }
  ) {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      showToast("User permissions updated");
      await loadData();
    } else {
      const err = (await res.json()) as { error?: string };
      showToast(err.error || "Unable to update user");
    }
  }

  if (forbidden) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center flex flex-col items-center gap-4">
        <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-error-container text-on-error-container">
          <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
            admin_panel_settings
          </span>
        </span>
        <h1 className="font-headline text-headline-md text-on-surface">
          Admin Permissions Required
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Only platform administrators can configure catalog pricing, user roles, and analytics.
        </p>
        <div className="flex gap-3">
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-md"
          >
            Back to Workspace
          </Link>
          <Link
            href="/signin"
            className="px-5 py-2.5 rounded border border-outline-variant text-primary font-label text-label-md"
          >
            Sign In as Admin
          </Link>
        </div>
      </div>
    );
  }

  if (authLoading || loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full animate-pulse">
        <div className="h-10 w-64 bg-surface-container rounded mb-6" />
        <div className="h-72 bg-surface-container rounded-lg" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-8 w-full">
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-md">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              admin_panel_settings
            </span>
            Admin Console
          </span>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
            Skill 365 Operations &amp; Analytics
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant">
            Configure catalog pricing, publish digital products, manage user roles, and monitor learner metrics.
          </p>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-1 shadow-sm">
          <span className="font-body text-body-sm text-on-surface-variant">
            Prototype Order Volume
          </span>
          <span className="font-headline text-headline-md text-primary tabular-nums">
            {formatPrice(data.metrics.totalRevenueCents, true)}
          </span>
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
            {data.metrics.totalOrders} confirmed orders
          </span>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-1 shadow-sm">
          <span className="font-body text-body-sm text-on-surface-variant">
            Platform Users
          </span>
          <span className="font-headline text-headline-md text-primary tabular-nums">
            {data.metrics.totalUsers}
          </span>
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
            {data.metrics.activeLearners} active learners
          </span>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-1 shadow-sm">
          <span className="font-body text-body-sm text-on-surface-variant">
            Course Enrollments
          </span>
          <span className="font-headline text-headline-md text-primary tabular-nums">
            {data.metrics.totalEnrollments}
          </span>
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
            {data.metrics.avgCompletion}% avg completion
          </span>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-1 shadow-sm">
          <span className="font-body text-body-sm text-on-surface-variant">
            Certificates Issued
          </span>
          <span className="font-headline text-headline-md text-primary tabular-nums">
            {data.metrics.certificatesIssued}
          </span>
          <span className="font-mono text-[12px] text-on-surface-variant">
            Verified credentials
          </span>
        </div>
      </section>

      {/* Tabs */}
      <div
        role="tablist"
        className="self-start inline-flex flex-wrap items-center gap-2 p-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant"
      >
        {(
          [
            { id: "analytics", label: "Orders & Analytics" },
            { id: "catalog", label: "Catalog & Pricing" },
            { id: "users", label: "Users & Permissions" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded font-label text-label-lg transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:text-primary hover:bg-surface-container-low"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Orders & Analytics */}
      {activeTab === "analytics" && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Recent Prototype Orders
            </h2>
            <span className="font-body text-body-sm text-on-surface-variant">
              Latest {data.recentOrders.length}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
                  <th className="px-6 py-3">Order #</th>
                  <th className="px-6 py-3">Learner</th>
                  <th className="px-6 py-3">Items</th>
                  <th className="px-6 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body text-body-md">
                {data.recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-surface-container-low/50">
                    <td className="px-6 py-4 font-mono text-mono-md text-primary whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-title text-title-md text-on-surface">
                        {order.customerName}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {order.customerEmail}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-on-surface-variant">
                      {order.items.map((i) => i.title).join(", ")}
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                      {formatPrice(order.totalCents, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 2: Catalog & Pricing */}
      {activeTab === "catalog" && (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              {/* Courses Table */}
              <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
                <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Recorded Courses ({data.catalog.courses.length})
                  </h2>
                </div>
                <div className="divide-y divide-outline-variant">
                  {data.catalog.courses.map((c) => {
                    const key = `course:${c.id}`;
                    return (
                      <div
                        key={c.id}
                        className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="font-title text-title-md text-on-surface">{c.title}</p>
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {c.category} · {c.instructor.name} · {c._count.enrollments} enrolled
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <div className="flex items-center gap-1">
                            <span className="font-mono text-body-sm">$</span>
                            <input
                              type="number"
                              min={0}
                              value={priceInputs[key] ?? ""}
                              onChange={(e) =>
                                setPriceInputs((prev) => ({ ...prev, [key]: e.target.value }))
                              }
                              className="w-20 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateCatalog("course", c.id, {
                                  priceCents: Math.round(Number(priceInputs[key] || 0) * 100),
                                })
                              }
                              className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateCatalog("course", c.id, { published: !c.published })
                            }
                            className={`px-3 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                              c.published
                                ? "bg-surface-container-low text-primary border border-outline-variant"
                                : "bg-error-container text-on-error-container"
                            }`}
                          >
                            {c.published ? "Published" : "Hidden"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Products & Bundles Table */}
              <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
                <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Digital Products &amp; Bundles ({data.catalog.products.length})
                  </h2>
                </div>
                <div className="divide-y divide-outline-variant">
                  {data.catalog.products.map((p) => {
                    const key = `product:${p.id}`;
                    return (
                      <div
                        key={p.id}
                        className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div>
                          <p className="font-title text-title-md text-on-surface">{p.title}</p>
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {p.kind} · {p._count.access} unlocks
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <div className="flex items-center gap-1">
                            <span className="font-mono text-body-sm">$</span>
                            <input
                              type="number"
                              min={0}
                              value={priceInputs[key] ?? ""}
                              onChange={(e) =>
                                setPriceInputs((prev) => ({ ...prev, [key]: e.target.value }))
                              }
                              className="w-20 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateCatalog("product", p.id, {
                                  priceCents: Math.round(Number(priceInputs[key] || 0) * 100),
                                })
                              }
                              className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateCatalog("product", p.id, { published: !p.published })
                            }
                            className={`px-3 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                              p.published
                                ? "bg-surface-container-low text-primary border border-outline-variant"
                                : "bg-error-container text-on-error-container"
                            }`}
                          >
                            {p.published ? "Published" : "Hidden"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Sidebar: Add Digital Product */}
            <aside className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Add Digital Product
              </h2>
              <form onSubmit={handleCreateProduct} className="flex flex-col gap-3">
                <select
                  value={itemKind}
                  onChange={(e) =>
                    setItemKind(e.target.value as "TEMPLATE" | "PROMPT_LIBRARY" | "BUNDLE")
                  }
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                >
                  <option value="TEMPLATE">Digital Template</option>
                  <option value="PROMPT_LIBRARY">Prompt Library</option>
                  <option value="BUNDLE">Bundle</option>
                </select>
                <input
                  type="text"
                  required
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  placeholder="Product title"
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md"
                />
                <input
                  type="text"
                  required
                  value={itemSubtitle}
                  onChange={(e) => setItemSubtitle(e.target.value)}
                  placeholder="Subtitle (e.g., Notion · Instant Download)"
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                />
                <textarea
                  rows={3}
                  required
                  value={itemDesc}
                  onChange={(e) => setItemDesc(e.target.value)}
                  placeholder="Description"
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                />
                <input
                  type="number"
                  min={0}
                  required
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  placeholder="Solo price USD"
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer"
                >
                  Publish to Catalog
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* Tab 3: Users & Permissions */}
      {activeTab === "users" && (
        <section className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              User Directory &amp; Role Permissions
            </h2>
            <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
              {data.users.length} accounts
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Activity</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body text-body-md">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-6 py-4">
                      <p className="font-title text-title-md text-on-surface">{u.name}</p>
                      <p className="font-body text-body-sm text-on-surface-variant">{u.email}</p>
                    </td>
                    <td className="px-6 py-4 font-body text-body-sm text-on-surface-variant tabular-nums">
                      {u._count.enrollments} courses · {u._count.orders} orders
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          handleUpdateUser(u.id, { role: e.target.value as UserRole })
                        }
                        className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-sm"
                      >
                        <option value="LEARNER">LEARNER</option>
                        <option value="TRAINER">TRAINER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleUpdateUser(u.id, { isActive: !u.isActive })}
                        className={`px-3 py-1 rounded-full font-label text-label-sm cursor-pointer ${
                          u.isActive
                            ? "bg-surface-container-low text-primary border border-outline-variant"
                            : "bg-error-container text-on-error-container"
                        }`}
                      >
                        {u.isActive ? "Active" : "Suspended"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
