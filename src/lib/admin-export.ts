import "server-only";
import ExcelJS from "exceljs";
import { prisma } from "./prisma";
import { BUYER_BACKGROUNDS } from "./buyer-details";

/**
 * Builds the Admin "Download Excel" report: Summary, Users, Orders and
 * Order Items sheets. All times are shown in India time (IST, UTC+5:30).
 */

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DATE_TIME_FORMAT = "dd-mmm-yyyy hh:mm AM/PM";
const MONEY_FORMAT = "#,##0.00";

/** Excel has no time zones, so we store the IST wall-clock time as the cell value. */
function toIstCell(date: Date | null | undefined): Date | null {
  if (!date) return null;
  return new Date(date.getTime() + IST_OFFSET_MS);
}

function formatIstLabel(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface ExportRange {
  /** Inclusive start, as a UTC instant (midnight IST of the chosen day). */
  from: Date | null;
  /** Exclusive end, as a UTC instant (midnight IST of the day after the chosen day). */
  to: Date | null;
  fromDay: string | null;
  toDay: string | null;
}

/** Reads "YYYY-MM-DD" days picked in India time. Returns an error message when invalid. */
export function parseExportRange(
  fromRaw: string | null,
  toRaw: string | null
): { range: ExportRange; error: null } | { range: null; error: string } {
  const fromDay = fromRaw?.trim() || null;
  const toDay = toRaw?.trim() || null;
  const dayStartIst = (day: string) => {
    if (!DAY_RE.test(day)) return null;
    const d = new Date(`${day}T00:00:00+05:30`);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  const from = fromDay ? dayStartIst(fromDay) : null;
  const toStart = toDay ? dayStartIst(toDay) : null;
  if (fromDay && !from) return { range: null, error: "The start date isn't a valid date." };
  if (toDay && !toStart) return { range: null, error: "The end date isn't a valid date." };
  const to = toStart ? new Date(toStart.getTime() + 24 * 60 * 60 * 1000) : null;
  if (from && to && from >= to) {
    return { range: null, error: "The start date must be on or before the end date." };
  }
  return { range: { from, to, fromDay, toDay }, error: null };
}

function rangeWhere(range: ExportRange) {
  if (!range.from && !range.to) return undefined;
  return {
    ...(range.from ? { gte: range.from } : {}),
    ...(range.to ? { lt: range.to } : {}),
  };
}

const BACKGROUND_LABELS: Record<string, string> = Object.fromEntries(
  BUYER_BACKGROUNDS.map((b) => [b.value, b.label])
);

const ROLE_LABELS: Record<string, string> = {
  LEARNER: "Learner",
  TRAINER: "Trainer",
  ADMIN: "Admin",
};

const ITEM_TYPE_LABELS: Record<string, string> = {
  COURSE: "Course",
  PRODUCT: "Digital product",
  WEBINAR: "Webinar",
};

function backgroundLabel(value: string | null | undefined): string {
  if (!value) return "";
  return BACKGROUND_LABELS[value] ?? value;
}

/**
 * The database doesn't record how someone signed up. Google sign-in saves the
 * Google profile photo, so a Google photo means the person has used Google.
 */
function signInMethod(avatarUrl: string | null): string {
  return avatarUrl && /googleusercontent\.com/i.test(avatarUrl)
    ? "Google"
    : "Email & password";
}

function styleTable(sheet: ExcelJS.Worksheet, columnCount: number) {
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0037B0" } };
  header.alignment = { vertical: "middle", wrapText: true };
  header.height = 22;
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  if (sheet.rowCount > 0) {
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: Math.max(1, sheet.rowCount), column: columnCount },
    };
  }
}

function countBy<T>(rows: T[], key: (row: T) => string): [string, number][] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const k = key(row) || "Not given";
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export async function buildAdminExport(range: ExportRange): Promise<Buffer> {
  const createdAt = rangeWhere(range);

  const [users, orders, courses, products, webinars] = await Promise.all([
    prisma.user.findMany({
      where: createdAt ? { createdAt } : undefined,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        avatarUrl: true,
        createdAt: true,
        buyerProfile: true,
        _count: { select: { orders: true, enrollments: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.findMany({
      where: createdAt ? { createdAt } : undefined,
      include: { items: true, buyerDetails: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.course.findMany({ select: { slug: true, priceCents: true } }),
    prisma.product.findMany({ select: { slug: true, priceCents: true, teamPriceCents: true } }),
    prisma.webinar.findMany({ select: { slug: true, priceCents: true } }),
  ]);

  /** Today's catalog price of an item, or null if it was removed from the catalog. */
  const catalogPrice = new Map<string, number>();
  for (const c of courses) catalogPrice.set(`COURSE:${c.slug}`, c.priceCents);
  for (const w of webinars) catalogPrice.set(`WEBINAR:${w.slug}`, w.priceCents);
  for (const pr of products) {
    catalogPrice.set(`PRODUCT:${pr.slug}:Solo`, pr.priceCents);
    catalogPrice.set(`PRODUCT:${pr.slug}:Team`, pr.teamPriceCents ?? pr.priceCents);
  }
  const listPriceCents = (i: { itemType: string; itemSlug: string; licenseTier: string | null }) =>
    i.itemType === "PRODUCT"
      ? catalogPrice.get(`PRODUCT:${i.itemSlug}:${i.licenseTier === "Team" ? "Team" : "Solo"}`) ?? null
      : catalogPrice.get(`${i.itemType}:${i.itemSlug}`) ?? null;
  const money = (cents: number) => (cents / 100).toFixed(2);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Skill 365 Admin";
  workbook.created = new Date();

  // ── Summary ──────────────────────────────────────────────────────────────
  const summary = workbook.addWorksheet("Summary");
  summary.columns = [
    { header: "", key: "a", width: 34 },
    { header: "", key: "b", width: 18 },
  ];
  const periodLabel =
    range.fromDay || range.toDay
      ? `${range.fromDay ?? "the beginning"} to ${range.toDay ?? "today"}`
      : "All time";

  const buyerEmails = new Set(
    orders.map((o) => (o.buyerDetails?.email ?? o.customerEmail).toLowerCase())
  );
  const revenueCents = orders.reduce((acc, o) => acc + o.totalCents, 0);
  const ordersWithDetails = orders.filter((o) => o.buyerDetails);

  const title = summary.getRow(1);
  title.getCell(1).value = "Skill 365 report";
  title.font = { bold: true, size: 16 };
  summary.addRow(["Downloaded on (IST)", formatIstLabel(new Date())]);
  summary.addRow(["Period", periodLabel]);
  summary.addRow([]);
  const kpis: [string, number][] = [
    [range.fromDay || range.toDay ? "New sign-ups in period" : "Total sign-ups", users.length],
    ["Orders", orders.length],
    ["Different buyers", buyerEmails.size],
    ["Total order value", revenueCents / 100],
  ];
  for (const [label, value] of kpis) {
    const row = summary.addRow([label, value]);
    row.getCell(1).font = { bold: true };
    if (label === "Total order value") row.getCell(2).numFmt = MONEY_FORMAT;
  }

  const addBreakdown = (heading: string, entries: [string, number][]) => {
    summary.addRow([]);
    const h = summary.addRow([heading, "Orders"]);
    h.font = { bold: true, color: { argb: "FFFFFFFF" } };
    h.eachCell((c) => {
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0037B0" } };
    });
    if (entries.length === 0) summary.addRow(["No orders yet", 0]);
    for (const [label, count] of entries) summary.addRow([label, count]);
  };
  addBreakdown("Orders by state", countBy(ordersWithDetails, (o) => o.buyerDetails!.state));
  addBreakdown(
    "Orders by city",
    countBy(ordersWithDetails, (o) => o.buyerDetails!.city.trim())
  );
  addBreakdown(
    "Orders by background",
    countBy(ordersWithDetails, (o) => backgroundLabel(o.buyerDetails!.background))
  );
  addBreakdown(
    "Orders by age group",
    countBy(ordersWithDetails, (o) => o.buyerDetails!.ageRange ?? "")
  );
  summary.addRow([]);
  const note = summary.addRow([
    "Notes: times are India time (IST). Age group is optional at checkout, so some buyers leave it blank. " +
      "City, state, phone and background are only known for people who have bought something.",
  ]);
  note.getCell(1).font = { italic: true, color: { argb: "FF555555" } };

  // ── Users ────────────────────────────────────────────────────────────────
  const usersSheet = workbook.addWorksheet("Users");
  usersSheet.columns = [
    { header: "Name", key: "name", width: 24 },
    { header: "Email", key: "email", width: 32 },
    { header: "Role", key: "role", width: 10 },
    { header: "Signs in with", key: "method", width: 17 },
    { header: "Account status", key: "status", width: 15 },
    { header: "Joined on (IST)", key: "joined", width: 22, style: { numFmt: DATE_TIME_FORMAT } },
    { header: "Phone", key: "phone", width: 16 },
    { header: "City", key: "city", width: 18 },
    { header: "State", key: "state", width: 20 },
    { header: "Background", key: "background", width: 22 },
    { header: "Age group", key: "age", width: 11 },
    { header: "Orders", key: "orders", width: 9 },
    { header: "Courses enrolled", key: "enrolled", width: 16 },
  ];
  for (const u of users) {
    const p = u.buyerProfile;
    usersSheet.addRow({
      name: u.name,
      email: u.email,
      role: ROLE_LABELS[u.role] ?? u.role,
      method: signInMethod(u.avatarUrl),
      status: u.isActive ? "Active" : "Suspended",
      joined: toIstCell(u.createdAt),
      phone: p?.phone ?? "",
      city: p?.city ?? "",
      state: p?.state ?? "",
      background: backgroundLabel(p?.background),
      age: p?.ageRange ?? "",
      orders: u._count.orders,
      enrolled: u._count.enrollments,
    });
  }
  styleTable(usersSheet, usersSheet.columns.length);

  // ── Orders (one row per purchase, with the buyer's details) ──────────────
  const ordersSheet = workbook.addWorksheet("Orders");
  ordersSheet.columns = [
    { header: "Order number", key: "number", width: 20 },
    { header: "Date & time (IST)", key: "date", width: 22, style: { numFmt: DATE_TIME_FORMAT } },
    { header: "Buyer name", key: "name", width: 24 },
    { header: "Email", key: "email", width: 32 },
    { header: "Phone", key: "phone", width: 16 },
    { header: "City", key: "city", width: 18 },
    { header: "State", key: "state", width: 20 },
    { header: "Background", key: "background", width: 22 },
    { header: "Age group", key: "age", width: 11 },
    { header: "What they bought (price of each)", key: "items", width: 56 },
    { header: "Number of items", key: "count", width: 15 },
    { header: "Order value", key: "amount", width: 13, style: { numFmt: MONEY_FORMAT } },
    { header: "Status", key: "status", width: 13 },
  ];
  for (const o of orders) {
    const b = o.buyerDetails;
    ordersSheet.addRow({
      number: o.orderNumber,
      date: toIstCell(o.createdAt),
      name: b?.fullName ?? o.customerName,
      email: b?.email ?? o.customerEmail,
      phone: b?.phone ?? "",
      city: b?.city ?? "",
      state: b?.state ?? "",
      background: backgroundLabel(b?.background),
      age: b?.ageRange ?? "",
      items: o.items
        .map((i) => `${i.title}${i.licenseTier ? ` (${i.licenseTier})` : ""}: ${money(i.priceCents)}`)
        .join(", "),
      count: o.items.length,
      amount: o.totalCents / 100,
      status: o.status.charAt(0) + o.status.slice(1).toLowerCase(),
    });
  }
  styleTable(ordersSheet, ordersSheet.columns.length);

  // ── Order items (one row per course / product / webinar bought) ──────────
  const itemsSheet = workbook.addWorksheet("Order items");
  itemsSheet.columns = [
    { header: "Order number", key: "number", width: 20 },
    { header: "Date & time (IST)", key: "date", width: 22, style: { numFmt: DATE_TIME_FORMAT } },
    { header: "Buyer email", key: "email", width: 32 },
    { header: "Type", key: "type", width: 16 },
    { header: "Item", key: "title", width: 44 },
    { header: "Licence", key: "license", width: 10 },
    { header: "Price paid", key: "price", width: 12, style: { numFmt: MONEY_FORMAT } },
    { header: "Catalog price today", key: "list", width: 19, style: { numFmt: MONEY_FORMAT } },
  ];
  for (const o of orders) {
    for (const i of o.items) {
      itemsSheet.addRow({
        number: o.orderNumber,
        date: toIstCell(o.createdAt),
        email: o.buyerDetails?.email ?? o.customerEmail,
        type: ITEM_TYPE_LABELS[i.itemType] ?? i.itemType,
        title: i.title,
        license: i.licenseTier ?? "",
        price: i.priceCents / 100,
        list: (() => {
          const cents = listPriceCents(i);
          return cents === null ? "Not in catalog" : cents / 100;
        })(),
      });
    }
  }
  styleTable(itemsSheet, itemsSheet.columns.length);

  const data = await workbook.xlsx.writeBuffer();
  return Buffer.from(data as ArrayBuffer);
}

export function exportFileName(range: ExportRange): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const part =
    range.fromDay || range.toDay ? `${range.fromDay ?? "start"}_to_${range.toDay ?? today}` : `all-time_${today}`;
  return `skill365-report_${part}.xlsx`;
}
