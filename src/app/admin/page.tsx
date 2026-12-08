"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserRole } from "@prisma/client";
import { useApp } from "@/components/providers/AppProviders";
import { formatPrice } from "@/lib/format";
import { SiteStudio, type StudioPanel } from "@/components/admin/studio/SiteStudio";
import { MediaLibrary } from "@/components/admin/studio/MediaLibrary";
import { MessagesPanel } from "@/components/admin/studio/MessagesPanel";
import { ExportPanel } from "@/components/admin/ExportPanel";
import { Card } from "@/components/admin/studio/fields";
import { useSiteSettings } from "@/components/providers/SiteSettingsProvider";

type AdminTab =
  | "analytics"
  | "catalog"
  | "users"
  | StudioPanel
  | "media"
  | "messages";

const BUSINESS_TABS: { id: AdminTab; label: string; icon: string }[] = [
  { id: "analytics", label: "Orders & Analytics", icon: "monitoring" },
  { id: "catalog", label: "Catalog & Pricing", icon: "sell" },
  { id: "users", label: "Users & Permissions", icon: "group" },
];

const SITE_EDITOR_TABS: { id: AdminTab; label: string; icon: string }[] = [
  { id: "branding", label: "Branding", icon: "branding_watermark" },
  { id: "appearance", label: "Appearance", icon: "palette" },
  { id: "pages", label: "Page Builder", icon: "view_agenda" },
  { id: "navigation", label: "Navigation", icon: "menu" },
  { id: "customer", label: "Customer Options", icon: "tune" },
  { id: "media", label: "Photos & Files", icon: "photo_library" },
  { id: "messages", label: "Messages", icon: "inbox" },
];

const STUDIO_PANELS: AdminTab[] = ["branding", "appearance", "pages", "navigation", "customer"];

interface AdminOrderItem {
  id: string;
  itemType: "COURSE" | "PRODUCT" | "WEBINAR";
  itemSlug: string;
  title: string;
  licenseTier: string | null;
  priceCents: number;
}

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalCents: number;
  cardLast4: string;
  status: string;
  createdAt: string;
  items: AdminOrderItem[];
}

interface AdminCourse {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: string;
  priceCents: number;
  published: boolean;
  instructor: { name: string };
  _count: { enrollments: number };
}

interface AdminProduct {
  id: string;
  slug: string;
  kind: string;
  title: string;
  subtitle: string;
  description: string;
  priceCents: number;
  teamPriceCents: number | null;
  compareAtCents: number | null;
  published: boolean;
  _count: { access: number };
}

interface AdminWebinar {
  id: string;
  slug: string;
  title: string;
  description: string;
  dateLabel: string;
  priceCents: number;
  status: string;
  seatsBooked: number;
  seatsTotal: number;
  published: boolean;
  host: { name: string };
  _count: { registrations: number };
}

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  title: string | null;
  isActive: boolean;
  createdAt: string;
  _count: { enrollments: number; orders: number };
}

interface AdminOverview {
  metrics: {
    totalRevenueCents: number;
    totalOrders: number;
    totalUsers: number;
    activeLearners: number;
    totalEnrollments: number;
    avgCompletion: number;
    certificatesIssued: number;
    courseRevenueCents?: number;
    productRevenueCents?: number;
    webinarRevenueCents?: number;
  };
  recentOrders: AdminOrder[];
  users: AdminUser[];
  catalog: {
    courses: AdminCourse[];
    products: AdminProduct[];
    webinars: AdminWebinar[];
  };
}

type ConfirmDeleteTarget =
  | {
      kind: "catalog";
      itemType: "course" | "product" | "webinar";
      id: string;
      title: string;
    }
  | {
      kind: "user";
      id: string;
      name: string;
      email: string;
    };

interface InlineEditDraft {
  key: string;
  type: "course" | "product" | "webinar";
  id: string;
  title: string;
  subtitle: string;
  description: string;
  initialSubtitle: string;
  initialDescription: string;
}

function pluralize(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : plural ?? `${singular}s`}`;
}

function formatProductKind(kind: string): string {
  switch (kind) {
    case "TEMPLATE":
      return "Template";
    case "PROMPT_LIBRARY":
      return "Prompt Library";
    case "BUNDLE":
      return "Bundle";
    default:
      return kind;
  }
}

function formatWebinarStatus(status: string): string {
  switch (status) {
    case "UPCOMING":
      return "Upcoming";
    case "LIVE":
      return "Live Now";
    case "REPLAY":
      return "Replay";
    default:
      return status;
  }
}

function formatItemType(itemType: string): string {
  switch (itemType) {
    case "COURSE":
      return "Course";
    case "PRODUCT":
      return "Digital Product";
    case "WEBINAR":
      return "Live Webinar";
    default:
      return itemType;
  }
}

function formatOrderStatus(status: string): string {
  if (!status) return "Confirmed";
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function parseUsdToCents(raw: string | undefined): number | null {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (Number.isNaN(num) || num < 0) return null;
  return Math.round(num * 100);
}

export default function AdminPortalPage() {
  const router = useRouter();
  const { user, authLoading, showToast } = useApp();
  const siteName = useSiteSettings().branding.siteName;
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("analytics");
  const [studioOpened, setStudioOpened] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState<number | null>(null);
  const isStudioTab = STUDIO_PANELS.includes(activeTab);

  useEffect(() => {
    if (isStudioTab) setStudioOpened(true);
  }, [isStudioTab]);

  // Open a tab from the URL, e.g. /admin?tab=branding
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab") as AdminTab | null;
    if (tab && [...BUSINESS_TABS, ...SITE_EDITOR_TABS].some((t) => t.id === tab)) setActiveTab(tab);
  }, []);

  // Unread badge for the Messages tab
  useEffect(() => {
    fetch("/api/admin/messages", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { messages: { status: string }[] } | null) => {
        if (json) setUnreadMessages(json.messages.filter((m) => m.status === "NEW").length);
      })
      .catch(() => undefined);
  }, []);

  // Orders tab state
  const [orderSearch, setOrderSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);

  // Catalog pricing inputs
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});
  const [teamPriceInputs, setTeamPriceInputs] = useState<Record<string, string>>({});
  const [compareAtInputs, setCompareAtInputs] = useState<Record<string, string>>({});

  // Inline metadata editor
  const [editingItem, setEditingItem] = useState<InlineEditDraft | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<ConfirmDeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Create new catalog item state (Product or Course)
  const [createItemType, setCreateItemType] = useState<"PRODUCT" | "COURSE">("PRODUCT");
  const [itemKind, setItemKind] = useState<"TEMPLATE" | "PROMPT_LIBRARY" | "BUNDLE">("TEMPLATE");
  const [courseCategory, setCourseCategory] = useState("AI & Automation");
  const [courseLevel, setCourseLevel] = useState("Intermediate");
  const [itemTitle, setItemTitle] = useState("");
  const [itemSubtitle, setItemSubtitle] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemPrice, setItemPrice] = useState("49");
  const [itemTeamPrice, setItemTeamPrice] = useState("");
  const [creatingCatalog, setCreatingCatalog] = useState(false);

  // Users tab state
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | UserRole>("ALL");
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserRole, setNewUserRole] = useState<UserRole>(UserRole.LEARNER);
  const [newUserPassword, setNewUserPassword] = useState("");
  const [creatingUser, setCreatingUser] = useState(false);
  const [resettingUserId, setResettingUserId] = useState<string | null>(null);
  const [issuedPassword, setIssuedPassword] = useState<{ who: string; password: string } | null>(null);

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
        const initialTeamPrices: Record<string, string> = {};
        const initialCompareAt: Record<string, string> = {};

        json.catalog.courses.forEach((c) => {
          initialPrices[`course:${c.id}`] = String(Math.round(c.priceCents / 100));
        });
        json.catalog.products.forEach((p) => {
          initialPrices[`product:${p.id}`] = String(Math.round(p.priceCents / 100));
          initialTeamPrices[`product:${p.id}`] =
            p.teamPriceCents !== null && p.teamPriceCents !== undefined
              ? String(Math.round(p.teamPriceCents / 100))
              : "";
          initialCompareAt[`product:${p.id}`] =
            p.compareAtCents !== null && p.compareAtCents !== undefined
              ? String(Math.round(p.compareAtCents / 100))
              : "";
        });
        json.catalog.webinars.forEach((w) => {
          initialPrices[`webinar:${w.id}`] = String(Math.round(w.priceCents / 100));
        });

        setPriceInputs(initialPrices);
        setTeamPriceInputs(initialTeamPrices);
        setCompareAtInputs(initialCompareAt);
      } else {
        showToast("Failed to load admin overview data", "error");
      }
    } catch {
      showToast("Network error while loading admin console", "error");
    } finally {
      setLoading(false);
    }
  }, [router, showToast]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/signin");
      return;
    }
    loadData();
  }, [authLoading, user, router, loadData]);

  // Escape key closes open modals
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (selectedOrder) setSelectedOrder(null);
        if (deleteTarget && !deleting) setDeleteTarget(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedOrder, deleteTarget, deleting]);

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    const q = orderSearch.trim().toLowerCase();
    if (!q) return data.recentOrders;
    return data.recentOrders.filter(
      (order) =>
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerEmail.toLowerCase().includes(q)
    );
  }, [data, orderSearch]);

  const revenueMix = useMemo(() => {
    if (!data) {
      return {
        courseCents: 0,
        productCents: 0,
        webinarCents: 0,
        totalCents: 0,
        coursePct: 0,
        productPct: 0,
        webinarPct: 0,
      };
    }

    let courseCents = data.metrics.courseRevenueCents ?? 0;
    let productCents = data.metrics.productRevenueCents ?? 0;
    let webinarCents = data.metrics.webinarRevenueCents ?? 0;

    if (
      data.metrics.courseRevenueCents === undefined &&
      data.metrics.productRevenueCents === undefined &&
      data.metrics.webinarRevenueCents === undefined
    ) {
      data.recentOrders.forEach((o) => {
        o.items.forEach((item) => {
          if (item.itemType === "COURSE") courseCents += item.priceCents;
          else if (item.itemType === "PRODUCT") productCents += item.priceCents;
          else if (item.itemType === "WEBINAR") webinarCents += item.priceCents;
        });
      });
    }

    const totalCents = courseCents + productCents + webinarCents;
    return {
      courseCents,
      productCents,
      webinarCents,
      totalCents,
      coursePct: totalCents > 0 ? Math.round((courseCents / totalCents) * 100) : 0,
      productPct: totalCents > 0 ? Math.round((productCents / totalCents) * 100) : 0,
      webinarPct: totalCents > 0 ? Math.round((webinarCents / totalCents) * 100) : 0,
    };
  }, [data]);

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = userSearch.trim().toLowerCase();
    return data.users.filter((u) => {
      const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
      const matchesQuery =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.title ?? "").toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [data, userSearch, roleFilter]);

  function handleExportCsv() {
    if (filteredOrders.length === 0) {
      showToast("No matching orders to export", "error");
      return;
    }

    const header = [
      "Order Number",
      "Order Date",
      "Customer Name",
      "Customer Email",
      "Items",
      "Item Prices",
      "Status",
      "Card Last 4",
      "Order Value",
    ];

    const rows = filteredOrders.map((order) => [
      order.orderNumber,
      formatDate(order.createdAt),
      order.customerName,
      order.customerEmail,
      order.items
        .map((i) => (i.licenseTier ? `${i.title} (${i.licenseTier})` : i.title))
        .join("; "),
      order.items
        .map((i) => `${i.title}: ${(i.priceCents / 100).toFixed(2)}`)
        .join("; "),
      formatOrderStatus(order.status),
      order.cardLast4 || "4242",
      (order.totalCents / 100).toFixed(2),
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute("download", `skill365-orders-${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`Exported ${pluralize(filteredOrders.length, "order")} to CSV`);
  }

  async function handleUpdateCatalog(
    type: "course" | "product" | "webinar",
    id: string,
    updates: {
      title?: string;
      subtitle?: string;
      description?: string;
      priceCents?: number;
      teamPriceCents?: number | null;
      compareAtCents?: number | null;
      published?: boolean;
    }
  ): Promise<boolean> {
    try {
      const res = await fetch(`/api/admin/catalog/${type}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        showToast("Catalog updated");
        await loadData();
        return true;
      }
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      showToast(err.error || "Unable to update catalog item", "error");
      return false;
    } catch {
      showToast("Network error while updating catalog item", "error");
      return false;
    }
  }

  async function handleSaveInlineEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingItem) return;

    setSavingEdit(true);
    try {
      const payload: {
        title?: string;
        subtitle?: string;
        description?: string;
      } = {
        title: editingItem.title.trim(),
      };

      if (editingItem.type === "course") {
        const subChanged = editingItem.subtitle.trim() !== editingItem.initialSubtitle.trim();
        const descChanged =
          editingItem.description.trim() !== editingItem.initialDescription.trim();
        if (subChanged) {
          payload.subtitle = editingItem.subtitle.trim();
        }
        if (descChanged) {
          payload.description = editingItem.description.trim();
        } else if (!subChanged) {
          payload.subtitle = editingItem.subtitle.trim();
        }
      } else if (editingItem.type === "product") {
        payload.subtitle = editingItem.subtitle.trim();
        payload.description = editingItem.description.trim();
      } else {
        payload.description = editingItem.description.trim();
      }

      const ok = await handleUpdateCatalog(editingItem.type, editingItem.id, payload);
      if (ok) {
        setEditingItem(null);
      }
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleCreateCatalogItem(e: React.FormEvent) {
    e.preventDefault();
    setCreatingCatalog(true);
    try {
      const parsedPrice = Number(itemPrice || 0);
      const parsedTeam = itemTeamPrice.trim() ? Number(itemTeamPrice) : undefined;

      const payload =
        createItemType === "COURSE"
          ? {
              itemType: "COURSE" as const,
              title: itemTitle,
              subtitle: itemSubtitle,
              description: itemDesc,
              priceCents: Math.max(0, Math.round(parsedPrice * 100)),
              category: courseCategory,
              level: courseLevel,
            }
          : {
              itemType: "PRODUCT" as const,
              kind: itemKind,
              title: itemTitle,
              subtitle: itemSubtitle,
              description: itemDesc,
              priceCents: Math.max(0, Math.round(parsedPrice * 100)),
              ...(parsedTeam !== undefined && !Number.isNaN(parsedTeam)
                ? { teamPriceCents: Math.max(0, Math.round(parsedTeam * 100)) }
                : {}),
            };

      const res = await fetch("/api/admin/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setItemTitle("");
        setItemSubtitle("");
        setItemDesc("");
        setItemPrice(createItemType === "COURSE" ? "79" : "49");
        setItemTeamPrice("");
        showToast(
          createItemType === "COURSE"
            ? "New recorded course published to catalog!"
            : "New digital product published to catalog!"
        );
        await loadData();
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Unable to create catalog item", "error");
      }
    } catch {
      showToast("Network error while creating catalog item", "error");
    } finally {
      setCreatingCatalog(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === "catalog") {
        const res = await fetch(
          `/api/admin/catalog/${deleteTarget.itemType}/${deleteTarget.id}`,
          { method: "DELETE" }
        );
        if (res.ok) {
          showToast(`Deleted "${deleteTarget.title}" from catalog`);
          if (editingItem?.id === deleteTarget.id) {
            setEditingItem(null);
          }
          setDeleteTarget(null);
          await loadData();
        } else {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          showToast(err.error || "Unable to delete catalog item", "error");
        }
      } else {
        const res = await fetch(`/api/admin/users/${deleteTarget.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          showToast(`Removed user account for ${deleteTarget.name}`);
          setDeleteTarget(null);
          await loadData();
        } else {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          showToast(err.error || "Unable to delete user", "error");
        }
      }
    } catch {
      showToast("Network error while deleting", "error");
    } finally {
      setDeleting(false);
    }
  }

  async function handleUpdateUser(
    id: string,
    updates: { role?: UserRole; isActive?: boolean; resetPassword?: boolean },
    userName?: string
  ) {
    if (updates.resetPassword) {
      setResettingUserId(id);
    }
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        if (updates.resetPassword) {
          const body = (await res.json().catch(() => ({}))) as { temporaryPassword?: string | null };
          if (body.temporaryPassword) {
            setIssuedPassword({ who: userName || "this user", password: body.temporaryPassword });
          }
          showToast(`New one-time password created${userName ? ` for ${userName}` : ""}`);
        } else {
          showToast("User permissions updated");
        }
        await loadData();
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Unable to update user", "error");
      }
    } catch {
      showToast("Network error while updating user", "error");
    } finally {
      setResettingUserId(null);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreatingUser(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUserName,
          email: newUserEmail,
          role: newUserRole,
          password: newUserPassword.trim() ? newUserPassword : undefined,
        }),
      });

      if (res.ok) {
        const body = (await res.json().catch(() => ({}))) as { temporaryPassword?: string | null };
        if (body.temporaryPassword) {
          setIssuedPassword({ who: newUserName, password: body.temporaryPassword });
        }
        showToast(`Created account for ${newUserName}`);
        setNewUserName("");
        setNewUserEmail("");
        setNewUserRole(UserRole.LEARNER);
        setNewUserPassword("");
        await loadData();
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(err.error || "Unable to create user", "error");
      }
    } catch {
      showToast("Network error while creating user", "error");
    } finally {
      setCreatingUser(false);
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

  const totalUnlocks = data.catalog.products.reduce((acc, p) => acc + p._count.access, 0);
  const totalWebinarRegs = data.catalog.webinars.reduce(
    (acc, w) => acc + w._count.registrations,
    0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-8 w-full">
      {/* Header + Quick Portal Switcher */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-md">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              admin_panel_settings
            </span>
            Admin Console
          </span>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
            {siteName} Operations &amp; Analytics
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant">
            Manage your catalog, users and orders — and change your site&apos;s content, look, logo and customer options with no code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/trainer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:border-primary hover:bg-surface-container-low font-label text-label-md transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              co_present
            </span>
            Trainer Studio
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-surface-container-lowest text-primary border border-outline-variant hover:border-primary hover:bg-surface-container-low font-label text-label-md transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              person
            </span>
            Student Workspace
          </Link>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 flex flex-col gap-1 shadow-sm">
          <span className="font-body text-body-sm text-on-surface-variant">
            Order Volume
          </span>
          <span className="font-headline text-headline-md text-primary tabular-nums">
            {formatPrice(data.metrics.totalRevenueCents, true)}
          </span>
          <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
            {pluralize(data.metrics.totalOrders, "confirmed order")}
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
            {pluralize(data.metrics.activeLearners, "active learner")}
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
            {data.metrics.certificatesIssued === 1
              ? "Verified credential"
              : "Verified credentials"}
          </span>
        </div>
      </section>

      {/* Tabs: business tools + no-code Site Editor */}
      <div className="flex flex-col gap-3">
        {[
          { title: "Business", tabs: BUSINESS_TABS },
          { title: "Site Editor — change your site with no code", tabs: SITE_EDITOR_TABS },
        ].map((group) => (
          <div key={group.title} className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm uppercase tracking-wide text-on-surface-variant">
              {group.title}
            </span>
            <div
              role="tablist"
              aria-label={group.title}
              className="self-start max-w-full inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant"
            >
              {group.tabs.map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded font-label text-label-lg transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-primary hover:bg-surface-container-low"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {tab.icon}
                  </span>
                  {tab.label}
                  {tab.id === "messages" && unreadMessages ? (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm tabular-nums leading-5 text-center">
                      {unreadMessages}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Site Editor (kept mounted so unpublished changes survive tab switches) */}
      {studioOpened && (
        <div hidden={!isStudioTab}>
          <SiteStudio panel={(isStudioTab ? activeTab : "branding") as StudioPanel} />
        </div>
      )}

      {activeTab === "media" && (
        <Card
          title="Photos & Files"
          icon="photo_library"
          description="Upload logos and photos once, then pick them anywhere in the Site Editor."
        >
          <MediaLibrary />
        </Card>
      )}

      {activeTab === "messages" && <MessagesPanel onUnreadChange={setUnreadMessages} />}

      {/* Tab 1: Orders & Analytics */}
      {activeTab === "analytics" && (
        <div className="flex flex-col gap-6">
          {/* Excel export */}
          <ExportPanel />

          {/* Revenue & Enrollment Breakdown */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Revenue Mix by Category
                </h2>
                <span className="font-mono text-mono-md text-primary tabular-nums">
                  {formatPrice(revenueMix.totalCents, true)}
                </span>
              </div>

              {/* Stacked Progress Bar */}
              <div className="w-full h-3 rounded-full bg-surface-container overflow-hidden flex">
                {revenueMix.totalCents > 0 ? (
                  <>
                    {revenueMix.coursePct > 0 && (
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${revenueMix.coursePct}%` }}
                        title={`Recorded Courses: ${revenueMix.coursePct}%`}
                      />
                    )}
                    {revenueMix.productPct > 0 && (
                      <div
                        className="h-full bg-tertiary transition-all"
                        style={{ width: `${revenueMix.productPct}%` }}
                        title={`Digital Products: ${revenueMix.productPct}%`}
                      />
                    )}
                    {revenueMix.webinarPct > 0 && (
                      <div
                        className="h-full bg-secondary transition-all"
                        style={{ width: `${revenueMix.webinarPct}%` }}
                        title={`Live Webinars: ${revenueMix.webinarPct}%`}
                      />
                    )}
                  </>
                ) : (
                  <div className="w-full h-full bg-surface-container-high" />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0" />
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Courses
                    </span>
                  </div>
                  <span className="font-mono text-title-md text-on-surface tabular-nums">
                    {formatPrice(revenueMix.courseCents, true)}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                    {revenueMix.coursePct}% of volume
                  </span>
                </div>

                <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-tertiary shrink-0" />
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Digital Products
                    </span>
                  </div>
                  <span className="font-mono text-title-md text-on-surface tabular-nums">
                    {formatPrice(revenueMix.productCents, true)}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                    {revenueMix.productPct}% of volume
                  </span>
                </div>

                <div className="p-3 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-secondary shrink-0" />
                    <span className="font-label text-label-sm text-on-surface-variant">
                      Live Webinars
                    </span>
                  </div>
                  <span className="font-mono text-title-md text-on-surface tabular-nums">
                    {formatPrice(revenueMix.webinarCents, true)}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                    {revenueMix.webinarPct}% of volume
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Enrollment &amp; Catalog Breakdown
                </h2>
                <span className="font-mono text-mono-md text-primary tabular-nums">
                  {data.metrics.avgCompletion}% Avg Progress
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between font-body text-body-sm">
                    <span className="text-on-surface">
                      Course Enrollments ({pluralize(data.catalog.courses.length, "course")})
                    </span>
                    <span className="font-mono text-primary tabular-nums">
                      {pluralize(data.metrics.totalEnrollments, "enrollment")}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(data.metrics.totalEnrollments > 0 ? 12 : 0, data.metrics.avgCompletion))}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between font-body text-body-sm">
                    <span className="text-on-surface">
                      Digital Products ({pluralize(data.catalog.products.length, "product")})
                    </span>
                    <span className="font-mono text-tertiary tabular-nums">
                      {pluralize(totalUnlocks, "unlock")}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-tertiary rounded-full"
                      style={{
                        width: `${
                          totalUnlocks + data.metrics.totalEnrollments + totalWebinarRegs > 0
                            ? Math.max(
                                totalUnlocks > 0 ? 10 : 0,
                                Math.round(
                                  (totalUnlocks /
                                    (totalUnlocks +
                                      data.metrics.totalEnrollments +
                                      totalWebinarRegs)) *
                                    100
                                )
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between font-body text-body-sm">
                    <span className="text-on-surface">
                      Live Webinars ({pluralize(data.catalog.webinars.length, "session")})
                    </span>
                    <span className="font-mono text-secondary tabular-nums">
                      {pluralize(totalWebinarRegs, "registration")}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-secondary rounded-full"
                      style={{
                        width: `${
                          totalUnlocks + data.metrics.totalEnrollments + totalWebinarRegs > 0
                            ? Math.max(
                                totalWebinarRegs > 0 ? 10 : 0,
                                Math.round(
                                  (totalWebinarRegs /
                                    (totalUnlocks +
                                      data.metrics.totalEnrollments +
                                      totalWebinarRegs)) *
                                    100
                                )
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Orders Table with Search & Export CSV */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Orders
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Showing {pluralize(filteredOrders.length, "order")} · Click an Order # to inspect itemized receipt
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <input
                    type="search"
                    aria-label="Search orders by order number, customer name, or email"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search order #, name, or email"
                    className="pl-9 pr-3 py-2 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm w-64"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-surface-container-low text-primary border border-outline-variant hover:border-primary font-label text-label-md cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    download
                  </span>
                  Export CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
                    <th className="px-6 py-3">Order #</th>
                    <th className="px-6 py-3">Order Date</th>
                    <th className="px-6 py-3">Learner</th>
                    <th className="px-6 py-3">Items &amp; prices</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Order value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-body text-body-md">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-10 text-center font-body text-body-md text-on-surface-variant"
                      >
                        No orders match your search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-surface-container-low/50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="font-mono text-mono-md text-primary hover:underline underline-offset-4 cursor-pointer text-left"
                          >
                            {order.orderNumber}
                          </button>
                        </td>
                        <td className="px-6 py-4 font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-title text-title-md text-on-surface">
                            {order.customerName}
                          </p>
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {order.customerEmail}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-on-surface-variant text-body-sm">
                          <ul className="flex flex-col gap-0.5">
                            {order.items.map((i) => (
                              <li key={i.id} className="flex justify-between gap-3">
                                <span>
                                  {i.title}
                                  {i.licenseTier ? ` (${i.licenseTier})` : ""}
                                </span>
                                <span className="font-mono tabular-nums whitespace-nowrap text-on-surface">
                                  {formatPrice(i.priceCents, true)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container-low text-primary border border-outline-variant font-label text-label-sm">
                            <span
                              className="material-symbols-outlined text-[14px]"
                              aria-hidden="true"
                            >
                              check_circle
                            </span>
                            {formatOrderStatus(order.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-mono-md font-semibold text-on-surface tabular-nums whitespace-nowrap">
                          {formatPrice(order.totalCents, true)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Tab 2: Catalog & Pricing */}
      {activeTab === "catalog" && (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              {/* Recorded Courses Card */}
              <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
                <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant flex items-center justify-between">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Recorded Courses ({data.catalog.courses.length})
                  </h2>
                  <Link
                    href="/trainer/launch"
                    className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-container"
                  >
                    Launch a new course
                  </Link>
                </div>
                <div className="divide-y divide-outline-variant">
                  {data.catalog.courses.map((c) => {
                    const key = `course:${c.id}`;
                    const isEditing = editingItem?.key === key;
                    return (
                      <div key={c.id} className="p-4 sm:px-6 flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <p className="font-title text-title-md text-on-surface">{c.title}</p>
                            <p className="font-body text-body-sm text-on-surface-variant">
                              {c.category} · {c.instructor.name} ·{" "}
                              {pluralize(c._count.enrollments, "enrollment")}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1">
                              <label
                                htmlFor={`price-${key}`}
                                className="font-mono text-body-sm text-on-surface-variant"
                              >
                                $
                              </label>
                              <input
                                id={`price-${key}`}
                                type="number"
                                min={0}
                                aria-label={`Price in USD for ${c.title}`}
                                value={priceInputs[key] ?? ""}
                                onChange={(e) =>
                                  setPriceInputs((prev) => ({ ...prev, [key]: e.target.value }))
                                }
                                className="w-20 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const nextCents = parseUsdToCents(priceInputs[key]);
                                  if (nextCents === null) {
                                    showToast("Please enter a valid non-negative price", "error");
                                    return;
                                  }
                                  handleUpdateCatalog("course", c.id, { priceCents: nextCents });
                                }}
                                className="px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-sm cursor-pointer"
                              >
                                Save
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setEditingItem(
                                  isEditing
                                    ? null
                                    : {
                                        key,
                                        type: "course",
                                        id: c.id,
                                        title: c.title,
                                        subtitle: c.subtitle,
                                        description: c.description,
                                        initialSubtitle: c.subtitle,
                                        initialDescription: c.description,
                                      }
                                )
                              }
                              className="px-3 py-1.5 rounded border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary font-label text-label-sm cursor-pointer"
                            >
                              {isEditing ? "Cancel" : "Edit"}
                            </button>

                            <Link
                              href={`/trainer/launch/${c.id}`}
                              className="px-3 py-1.5 rounded border border-outline-variant bg-surface-container-low text-primary hover:border-primary font-label text-label-sm"
                            >
                              Launch editor
                            </Link>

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

                            <button
                              type="button"
                              aria-label={`Delete ${c.title}`}
                              onClick={() =>
                                setDeleteTarget({
                                  kind: "catalog",
                                  itemType: "course",
                                  id: c.id,
                                  title: c.title,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant text-error hover:bg-error-container hover:text-on-error-container font-label text-label-sm cursor-pointer transition-colors"
                            >
                              <span
                                className="material-symbols-outlined text-[16px]"
                                aria-hidden="true"
                              >
                                delete
                              </span>
                              Delete
                            </button>
                          </div>
                        </div>

                        {isEditing && editingItem && (
                          <form
                            onSubmit={handleSaveInlineEdit}
                            className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-3"
                          >
                            <div className="flex flex-col gap-1">
                              <label
                                htmlFor={`edit-title-${key}`}
                                className="font-label text-label-sm text-on-surface"
                              >
                                Course Title
                              </label>
                              <input
                                id={`edit-title-${key}`}
                                type="text"
                                required
                                value={editingItem.title}
                                onChange={(e) =>
                                  setEditingItem((prev) =>
                                    prev ? { ...prev, title: e.target.value } : null
                                  )
                                }
                                className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md"
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label
                                htmlFor={`edit-subtitle-${key}`}
                                className="font-label text-label-sm text-on-surface"
                              >
                                Subtitle
                              </label>
                              <input
                                id={`edit-subtitle-${key}`}
                                type="text"
                                required
                                value={editingItem.subtitle}
                                onChange={(e) =>
                                  setEditingItem((prev) =>
                                    prev ? { ...prev, subtitle: e.target.value } : null
                                  )
                                }
                                className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label
                                htmlFor={`edit-desc-${key}`}
                                className="font-label text-label-sm text-on-surface"
                              >
                                Card Description
                              </label>
                              <textarea
                                id={`edit-desc-${key}`}
                                rows={2}
                                required
                                value={editingItem.description}
                                onChange={(e) =>
                                  setEditingItem((prev) =>
                                    prev ? { ...prev, description: e.target.value } : null
                                  )
                                }
                                className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                              />
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingItem(null)}
                                className="px-3 py-1.5 rounded border border-outline-variant text-on-surface-variant font-label text-label-sm cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={savingEdit}
                                className="px-4 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm cursor-pointer disabled:opacity-60"
                              >
                                {savingEdit ? "Saving..." : "Save Changes"}
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Digital Products & Bundles Card */}
              <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
                <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Digital Products &amp; Bundles ({data.catalog.products.length})
                  </h2>
                </div>
                <div className="divide-y divide-outline-variant">
                  {data.catalog.products.map((p) => {
                    const key = `product:${p.id}`;
                    const isEditing = editingItem?.key === key;
                    return (
                      <div key={p.id} className="p-4 sm:px-6 flex flex-col gap-4">
                        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="font-title text-title-md text-on-surface">{p.title}</p>
                            <p className="font-body text-body-sm text-on-surface-variant">
                              {formatProductKind(p.kind)} · {pluralize(p._count.access, "unlock")}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-end gap-2.5">
                            <div className="flex flex-col gap-0.5">
                              <label
                                htmlFor={`solo-${key}`}
                                className="font-label text-[11px] text-on-surface-variant"
                              >
                                Solo ($)
                              </label>
                              <input
                                id={`solo-${key}`}
                                type="number"
                                min={0}
                                value={priceInputs[key] ?? ""}
                                onChange={(e) =>
                                  setPriceInputs((prev) => ({ ...prev, [key]: e.target.value }))
                                }
                                className="w-20 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                              />
                            </div>

                            <div className="flex flex-col gap-0.5">
                              <label
                                htmlFor={`team-${key}`}
                                className="font-label text-[11px] text-on-surface-variant"
                              >
                                Team ($)
                              </label>
                              <input
                                id={`team-${key}`}
                                type="number"
                                min={0}
                                placeholder="—"
                                value={teamPriceInputs[key] ?? ""}
                                onChange={(e) =>
                                  setTeamPriceInputs((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }))
                                }
                                className="w-20 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                              />
                            </div>

                            <div className="flex flex-col gap-0.5">
                              <label
                                htmlFor={`compare-${key}`}
                                className="font-label text-[11px] text-on-surface-variant"
                              >
                                Compare-at ($)
                              </label>
                              <input
                                id={`compare-${key}`}
                                type="number"
                                min={0}
                                placeholder="—"
                                value={compareAtInputs[key] ?? ""}
                                onChange={(e) =>
                                  setCompareAtInputs((prev) => ({
                                    ...prev,
                                    [key]: e.target.value,
                                  }))
                                }
                                className="w-24 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                const soloCents = parseUsdToCents(priceInputs[key]);
                                if (soloCents === null) {
                                  showToast("Please enter a valid Solo price", "error");
                                  return;
                                }
                                const rawTeam = (teamPriceInputs[key] ?? "").trim();
                                const teamCents = rawTeam ? parseUsdToCents(rawTeam) : null;
                                if (rawTeam && teamCents === null) {
                                  showToast("Please enter a valid Team price", "error");
                                  return;
                                }
                                const rawCompare = (compareAtInputs[key] ?? "").trim();
                                const compareCents = rawCompare ? parseUsdToCents(rawCompare) : null;
                                if (rawCompare && compareCents === null) {
                                  showToast("Please enter a valid Compare-at price", "error");
                                  return;
                                }
                                handleUpdateCatalog("product", p.id, {
                                  priceCents: soloCents,
                                  teamPriceCents: teamCents,
                                  compareAtCents: compareCents,
                                });
                              }}
                              className="px-3 py-2 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-sm cursor-pointer"
                            >
                              Save
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setEditingItem(
                                  isEditing
                                    ? null
                                    : {
                                        key,
                                        type: "product",
                                        id: p.id,
                                        title: p.title,
                                        subtitle: p.subtitle,
                                        description: p.description,
                                        initialSubtitle: p.subtitle,
                                        initialDescription: p.description,
                                      }
                                )
                              }
                              className="px-3 py-2 rounded border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary font-label text-label-sm cursor-pointer"
                            >
                              {isEditing ? "Cancel" : "Edit"}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateCatalog("product", p.id, { published: !p.published })
                              }
                              className={`px-3 py-2 rounded-full font-label text-label-sm cursor-pointer ${
                                p.published
                                  ? "bg-surface-container-low text-primary border border-outline-variant"
                                  : "bg-error-container text-on-error-container"
                              }`}
                            >
                              {p.published ? "Published" : "Hidden"}
                            </button>

                            <button
                              type="button"
                              aria-label={`Delete ${p.title}`}
                              onClick={() =>
                                setDeleteTarget({
                                  kind: "catalog",
                                  itemType: "product",
                                  id: p.id,
                                  title: p.title,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-2 rounded border border-outline-variant text-error hover:bg-error-container hover:text-on-error-container font-label text-label-sm cursor-pointer transition-colors"
                            >
                              <span
                                className="material-symbols-outlined text-[16px]"
                                aria-hidden="true"
                              >
                                delete
                              </span>
                              Delete
                            </button>
                          </div>
                        </div>

                        {isEditing && editingItem && (
                          <form
                            onSubmit={handleSaveInlineEdit}
                            className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-3"
                          >
                            <div className="flex flex-col gap-1">
                              <label
                                htmlFor={`edit-title-${key}`}
                                className="font-label text-label-sm text-on-surface"
                              >
                                Product Title
                              </label>
                              <input
                                id={`edit-title-${key}`}
                                type="text"
                                required
                                value={editingItem.title}
                                onChange={(e) =>
                                  setEditingItem((prev) =>
                                    prev ? { ...prev, title: e.target.value } : null
                                  )
                                }
                                className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md"
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label
                                htmlFor={`edit-subtitle-${key}`}
                                className="font-label text-label-sm text-on-surface"
                              >
                                Subtitle
                              </label>
                              <input
                                id={`edit-subtitle-${key}`}
                                type="text"
                                required
                                value={editingItem.subtitle}
                                onChange={(e) =>
                                  setEditingItem((prev) =>
                                    prev ? { ...prev, subtitle: e.target.value } : null
                                  )
                                }
                                className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                              />
                            </div>
                            <div className="flex flex-col gap-1">
                              <label
                                htmlFor={`edit-desc-${key}`}
                                className="font-label text-label-sm text-on-surface"
                              >
                                Description
                              </label>
                              <textarea
                                id={`edit-desc-${key}`}
                                rows={2}
                                required
                                value={editingItem.description}
                                onChange={(e) =>
                                  setEditingItem((prev) =>
                                    prev ? { ...prev, description: e.target.value } : null
                                  )
                                }
                                className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                              />
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingItem(null)}
                                className="px-3 py-1.5 rounded border border-outline-variant text-on-surface-variant font-label text-label-sm cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={savingEdit}
                                className="px-4 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm cursor-pointer disabled:opacity-60"
                              >
                                {savingEdit ? "Saving..." : "Save Changes"}
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Live Webinars Management Card */}
              <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
                <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Live Webinars ({data.catalog.webinars.length})
                  </h2>
                </div>
                <div className="divide-y divide-outline-variant">
                  {data.catalog.webinars.length === 0 ? (
                    <div className="p-6 text-center font-body text-body-md text-on-surface-variant">
                      No webinars scheduled yet.
                    </div>
                  ) : (
                    data.catalog.webinars.map((w) => {
                      const key = `webinar:${w.id}`;
                      const isEditing = editingItem?.key === key;
                      return (
                        <div key={w.id} className="p-4 sm:px-6 flex flex-col gap-4">
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-title text-title-md text-on-surface">{w.title}</p>
                                <span className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant font-label text-[11px] text-primary">
                                  {formatWebinarStatus(w.status)}
                                </span>
                              </div>
                              <p className="font-body text-body-sm text-on-surface-variant">
                                {w.dateLabel} · {w.host.name} ·{" "}
                                {pluralize(w._count.registrations, "registration")}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex items-center gap-1">
                                <label
                                  htmlFor={`price-${key}`}
                                  className="font-mono text-body-sm text-on-surface-variant"
                                >
                                  $
                                </label>
                                <input
                                  id={`price-${key}`}
                                  type="number"
                                  min={0}
                                  aria-label={`Price in USD for ${w.title}`}
                                  value={priceInputs[key] ?? ""}
                                  onChange={(e) =>
                                    setPriceInputs((prev) => ({
                                      ...prev,
                                      [key]: e.target.value,
                                    }))
                                  }
                                  className="w-20 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextCents = parseUsdToCents(priceInputs[key]);
                                    if (nextCents === null) {
                                      showToast("Please enter a valid non-negative price", "error");
                                      return;
                                    }
                                    handleUpdateCatalog("webinar", w.id, { priceCents: nextCents });
                                  }}
                                  className="px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-sm cursor-pointer"
                                >
                                  Save
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  setEditingItem(
                                    isEditing
                                      ? null
                                      : {
                                          key,
                                          type: "webinar",
                                          id: w.id,
                                          title: w.title,
                                          subtitle: "",
                                          description: w.description,
                                          initialSubtitle: "",
                                          initialDescription: w.description,
                                        }
                                  )
                                }
                                className="px-3 py-1.5 rounded border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary font-label text-label-sm cursor-pointer"
                              >
                                {isEditing ? "Cancel" : "Edit"}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateCatalog("webinar", w.id, {
                                    published: !w.published,
                                  })
                                }
                                className={`px-3 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                                  w.published
                                    ? "bg-surface-container-low text-primary border border-outline-variant"
                                    : "bg-error-container text-on-error-container"
                                }`}
                              >
                                {w.published ? "Published" : "Hidden"}
                              </button>

                              <button
                                type="button"
                                aria-label={`Delete ${w.title}`}
                                onClick={() =>
                                  setDeleteTarget({
                                    kind: "catalog",
                                    itemType: "webinar",
                                    id: w.id,
                                    title: w.title,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant text-error hover:bg-error-container hover:text-on-error-container font-label text-label-sm cursor-pointer transition-colors"
                              >
                                <span
                                  className="material-symbols-outlined text-[16px]"
                                  aria-hidden="true"
                                >
                                  delete
                                </span>
                                Delete
                              </button>
                            </div>
                          </div>

                          {isEditing && editingItem && (
                            <form
                              onSubmit={handleSaveInlineEdit}
                              className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-3"
                            >
                              <div className="flex flex-col gap-1">
                                <label
                                  htmlFor={`edit-title-${key}`}
                                  className="font-label text-label-sm text-on-surface"
                                >
                                  Webinar Title
                                </label>
                                <input
                                  id={`edit-title-${key}`}
                                  type="text"
                                  required
                                  value={editingItem.title}
                                  onChange={(e) =>
                                    setEditingItem((prev) =>
                                      prev ? { ...prev, title: e.target.value } : null
                                    )
                                  }
                                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md"
                                />
                              </div>
                              <div className="flex flex-col gap-1">
                                <label
                                  htmlFor={`edit-desc-${key}`}
                                  className="font-label text-label-sm text-on-surface"
                                >
                                  Description
                                </label>
                                <textarea
                                  id={`edit-desc-${key}`}
                                  rows={2}
                                  required
                                  value={editingItem.description}
                                  onChange={(e) =>
                                    setEditingItem((prev) =>
                                      prev ? { ...prev, description: e.target.value } : null
                                    )
                                  }
                                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                                />
                              </div>
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingItem(null)}
                                  className="px-3 py-1.5 rounded border border-outline-variant text-on-surface-variant font-label text-label-sm cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  disabled={savingEdit}
                                  className="px-4 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm cursor-pointer disabled:opacity-60"
                                >
                                  {savingEdit ? "Saving..." : "Save Changes"}
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Right Sidebar: Create Course or Digital Product */}
            <aside className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Add to Catalog
              </h2>
              <form onSubmit={handleCreateCatalogItem} className="flex flex-col gap-3.5">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="create-item-type"
                    className="font-label text-label-md text-on-surface"
                  >
                    Catalog Item Type
                  </label>
                  <select
                    id="create-item-type"
                    value={createItemType}
                    onChange={(e) => {
                      const next = e.target.value as "PRODUCT" | "COURSE";
                      setCreateItemType(next);
                      setItemPrice(next === "COURSE" ? "79" : "49");
                    }}
                    className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                  >
                    <option value="PRODUCT">Digital Product</option>
                    <option value="COURSE">Recorded Course</option>
                  </select>
                </div>

                {createItemType === "PRODUCT" ? (
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="create-product-kind"
                      className="font-label text-label-md text-on-surface"
                    >
                      Product Category
                    </label>
                    <select
                      id="create-product-kind"
                      value={itemKind}
                      onChange={(e) =>
                        setItemKind(
                          e.target.value as "TEMPLATE" | "PROMPT_LIBRARY" | "BUNDLE"
                        )
                      }
                      className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                    >
                      <option value="TEMPLATE">Template</option>
                      <option value="PROMPT_LIBRARY">Prompt Library</option>
                      <option value="BUNDLE">Bundle</option>
                    </select>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="create-course-category"
                        className="font-label text-label-md text-on-surface"
                      >
                        Category
                      </label>
                      <select
                        id="create-course-category"
                        value={courseCategory}
                        onChange={(e) => setCourseCategory(e.target.value)}
                        className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                      >
                        <option value="AI & Automation">AI &amp; Automation</option>
                        <option value="Product & Design">Product &amp; Design</option>
                        <option value="Analytics & Data">Analytics &amp; Data</option>
                        <option value="Engineering & Ops">Engineering &amp; Ops</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="create-course-level"
                        className="font-label text-label-md text-on-surface"
                      >
                        Difficulty Level
                      </label>
                      <select
                        id="create-course-level"
                        value={courseLevel}
                        onChange={(e) => setCourseLevel(e.target.value)}
                        className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="create-item-title"
                    className="font-label text-label-md text-on-surface"
                  >
                    {createItemType === "COURSE" ? "Course Title" : "Product Title"}
                  </label>
                  <input
                    id="create-item-title"
                    type="text"
                    required
                    minLength={3}
                    value={itemTitle}
                    onChange={(e) => setItemTitle(e.target.value)}
                    placeholder={
                      createItemType === "COURSE"
                        ? "e.g., Applied Agentic Systems"
                        : "e.g., SaaS Launch Playbook"
                    }
                    className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="create-item-subtitle"
                    className="font-label text-label-md text-on-surface"
                  >
                    Subtitle
                  </label>
                  <input
                    id="create-item-subtitle"
                    type="text"
                    required
                    minLength={3}
                    value={itemSubtitle}
                    onChange={(e) => setItemSubtitle(e.target.value)}
                    placeholder={
                      createItemType === "COURSE"
                        ? "One-line outcome summary"
                        : "e.g., Notion · Instant Download"
                    }
                    className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="create-item-desc"
                    className="font-label text-label-md text-on-surface"
                  >
                    Description
                  </label>
                  <textarea
                    id="create-item-desc"
                    rows={3}
                    required
                    minLength={8}
                    value={itemDesc}
                    onChange={(e) => setItemDesc(e.target.value)}
                    placeholder="Detailed description (minimum 8 characters)"
                    className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                  />
                </div>

                {createItemType === "PRODUCT" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="create-item-price"
                        className="font-label text-label-md text-on-surface"
                      >
                        Solo Price (₹)
                      </label>
                      <input
                        id="create-item-price"
                        type="number"
                        min={0}
                        required
                        value={itemPrice}
                        onChange={(e) => setItemPrice(e.target.value)}
                        className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="create-item-team-price"
                        className="font-label text-label-md text-on-surface"
                      >
                        Team Price (₹)
                      </label>
                      <input
                        id="create-item-team-price"
                        type="number"
                        min={0}
                        placeholder="Auto (2× Solo)"
                        value={itemTeamPrice}
                        onChange={(e) => setItemTeamPrice(e.target.value)}
                        className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="create-item-price"
                      className="font-label text-label-md text-on-surface"
                    >
                      Course Price (₹)
                    </label>
                    <input
                      id="create-item-price"
                      type="number"
                      min={0}
                      required
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value)}
                      className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-mono text-body-sm"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={creatingCatalog}
                  className="w-full py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer disabled:opacity-60"
                >
                  {creatingCatalog ? "Publishing..." : "Publish to Catalog"}
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* Tab 3: Users & Permissions */}
      {activeTab === "users" && (
        <div className="flex flex-col gap-6">
          {/* Create / Invite User Inline Form */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Create / Invite User
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Leave the password blank to create a random one-time password.
                </p>
              </div>
            </div>
            {issuedPassword && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded border border-outline-variant bg-surface-container-low">
                <p className="font-body text-body-md text-on-surface">
                  One-time password for {issuedPassword.who}:{" "}
                  <code className="font-mono select-all">{issuedPassword.password}</code>. Send it to them privately; it is shown only once.
                </p>
                <button
                  type="button"
                  onClick={() => setIssuedPassword(null)}
                  className="font-label text-label-md text-primary hover:underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            <form
              onSubmit={handleCreateUser}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
            >
              <div className="lg:col-span-3 flex flex-col gap-1">
                <label htmlFor="invite-name" className="font-label text-label-md text-on-surface">
                  Full Name
                </label>
                <input
                  id="invite-name"
                  type="text"
                  required
                  minLength={2}
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                />
              </div>

              <div className="lg:col-span-3 flex flex-col gap-1">
                <label htmlFor="invite-email" className="font-label text-label-md text-on-surface">
                  Email Address
                </label>
                <input
                  id="invite-email"
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="name@email.com"
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                />
              </div>

              <div className="lg:col-span-2 flex flex-col gap-1">
                <label htmlFor="invite-role" className="font-label text-label-md text-on-surface">
                  Role
                </label>
                <select
                  id="invite-role"
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                >
                  <option value="LEARNER">Learner</option>
                  <option value="TRAINER">Trainer</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>

              <div className="lg:col-span-2 flex flex-col gap-1">
                <label
                  htmlFor="invite-password"
                  className="font-label text-label-md text-on-surface"
                >
                  Password (optional)
                </label>
                <input
                  id="invite-password"
                  type="password"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="Default password"
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm"
                />
              </div>

              <div className="lg:col-span-2">
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="w-full py-2.5 px-4 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {creatingUser ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>
          </section>

          {/* User Directory Table */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  User Directory &amp; Role Permissions
                </h2>
                <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                  {pluralize(filteredUsers.length, "account")}
                  {filteredUsers.length !== data.users.length
                    ? ` of ${data.users.length} total`
                    : ""}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <input
                    type="search"
                    aria-label="Search users by name or email"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name or email"
                    className="pl-9 pr-3 py-2 rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-sm w-56"
                  />
                </div>

                <select
                  aria-label="Filter users by role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as "ALL" | UserRole)}
                  className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-sm py-2"
                >
                  <option value="ALL">All Roles</option>
                  <option value="LEARNER">Learner</option>
                  <option value="TRAINER">Trainer</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
                    <th className="px-6 py-3">User</th>
                    <th className="px-6 py-3">Activity</th>
                    <th className="px-6 py-3">Role</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-body text-body-md">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-10 text-center font-body text-body-md text-on-surface-variant"
                      >
                        No user accounts match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isSelf = u.id === user?.id;
                      return (
                        <tr key={u.id} className="hover:bg-surface-container-low/50">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <p className="font-title text-title-md text-on-surface">{u.name}</p>
                              {isSelf && (
                                <span className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant font-label text-[11px] text-primary">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="font-body text-body-sm text-on-surface-variant">
                              {u.email}
                            </p>
                            <p className="font-mono text-[11px] text-on-surface-variant mt-0.5">
                              Joined {formatDate(u.createdAt)}
                            </p>
                          </td>
                          <td className="px-6 py-4 font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                            {pluralize(u._count.enrollments, "course")} ·{" "}
                            {pluralize(u._count.orders, "order")}
                          </td>
                          <td className="px-6 py-4">
                            <select
                              aria-label={`Role for ${u.name}`}
                              value={u.role}
                              onChange={(e) =>
                                handleUpdateUser(u.id, { role: e.target.value as UserRole })
                              }
                              className="rounded border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-sm"
                            >
                              <option value="LEARNER">Learner</option>
                              <option value="TRAINER">Trainer</option>
                              <option value="ADMIN">Admin</option>
                            </select>
                          </td>
                          <td className="px-6 py-4">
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
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={resettingUserId === u.id}
                                onClick={() =>
                                  handleUpdateUser(u.id, { resetPassword: true }, u.name)
                                }
                                className="px-3 py-1.5 rounded border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary font-label text-label-sm cursor-pointer disabled:opacity-60"
                              >
                                {resettingUserId === u.id ? "Resetting..." : "Reset Password"}
                              </button>
                              <button
                                type="button"
                                disabled={isSelf}
                                title={
                                  isSelf
                                    ? "Cannot delete your own active Admin account"
                                    : `Delete ${u.name}`
                                }
                                onClick={() =>
                                  setDeleteTarget({
                                    kind: "user",
                                    id: u.id,
                                    name: u.name,
                                    email: u.email,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-outline-variant text-error hover:bg-error-container hover:text-on-error-container font-label text-label-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                              >
                                <span
                                  className="material-symbols-outlined text-[16px]"
                                  aria-hidden="true"
                                >
                                  delete
                                </span>
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Itemized Order Receipt Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-receipt-title"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="relative z-10 w-full max-w-lg bg-surface-container-lowest border border-outline-variant rounded-lg shadow-xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-primary uppercase">
                  Order Receipt
                </span>
                <h3
                  id="order-receipt-title"
                  className="font-headline text-headline-sm text-on-surface font-mono"
                >
                  {selectedOrder.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close receipt modal"
                onClick={() => setSelectedOrder(null)}
                className="inline-flex items-center justify-center w-9 h-9 rounded text-on-surface-variant hover:bg-surface-container hover:text-primary cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="p-6 flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-4 text-body-sm">
                <div>
                  <p className="font-label text-label-sm text-on-surface-variant">Customer</p>
                  <p className="font-title text-title-md text-on-surface">
                    {selectedOrder.customerName}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {selectedOrder.customerEmail}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-label text-label-sm text-on-surface-variant">Order Date</p>
                  <p className="font-body text-body-sm text-on-surface">
                    {formatDateTime(selectedOrder.createdAt)}
                  </p>
                  <p className="font-mono text-[12px] text-on-surface-variant mt-1">
                    Card •••• {selectedOrder.cardLast4 || "4242"} ·{" "}
                    {formatOrderStatus(selectedOrder.status)}
                  </p>
                </div>
              </div>

              <div className="border-t border-b border-outline-variant divide-y divide-outline-variant">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="py-3 flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-1 min-w-0">
                      <p className="font-title text-title-md text-on-surface">{item.title}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant font-label text-[11px] text-primary">
                          {formatItemType(item.itemType)}
                        </span>
                        {item.licenseTier && (
                          <span className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant font-label text-[11px] text-on-surface-variant">
                            {item.licenseTier} License
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                      {formatPrice(item.priceCents, true)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="font-title text-title-md text-on-surface">Total Paid</span>
                <span className="font-mono text-headline-sm text-primary tabular-nums">
                  {formatPrice(selectedOrder.totalCents, true)}
                </span>
              </div>
            </div>

            <div className="px-6 py-4 bg-surface-container-low border-t border-outline-variant flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2 rounded bg-primary text-on-primary font-label text-label-md cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => !deleting && setDeleteTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-lg shadow-xl overflow-hidden">
            <div className="p-6 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-error-container text-on-error-container shrink-0">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    warning
                  </span>
                </span>
                <h3
                  id="confirm-delete-title"
                  className="font-headline text-headline-sm text-on-surface"
                >
                  {deleteTarget.kind === "user"
                    ? "Delete User Account?"
                    : "Delete Catalog Item?"}
                </h3>
              </div>

              <p className="font-body text-body-md text-on-surface-variant">
                {deleteTarget.kind === "user" ? (
                  <>
                    Are you sure you want to permanently delete{" "}
                    <strong className="text-on-surface">{deleteTarget.name}</strong> (
                    {deleteTarget.email})? All enrollments, orders, and access grants for this
                    account will also be removed.
                  </>
                ) : (
                  <>
                    Are you sure you want to permanently delete{" "}
                    <strong className="text-on-surface">{deleteTarget.title}</strong>? This action
                    cannot be undone.
                  </>
                )}
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded border border-outline-variant text-on-surface font-label text-label-md cursor-pointer disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 rounded bg-error text-on-error font-label text-label-md cursor-pointer disabled:opacity-60"
                >
                  {deleting ? "Deleting..." : "Confirm Delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
