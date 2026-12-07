"use client";

import React, { useState } from "react";
import { Card } from "@/components/admin/studio/fields";

const inputClass =
  "rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-3 py-2 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary";

/** Today's date in India time, as YYYY-MM-DD. */
function istDay(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}

const PRESETS: { id: string; label: string; range: () => [string, string] }[] = [
  { id: "all", label: "All time", range: () => ["", ""] },
  { id: "7", label: "Last 7 days", range: () => [istDay(-6), istDay()] },
  { id: "30", label: "Last 30 days", range: () => [istDay(-29), istDay()] },
  { id: "month", label: "This month", range: () => [`${istDay().slice(0, 8)}01`, istDay()] },
];

/** Admin "Download Excel" box: users, buyers and orders as an .xlsx file. */
export function ExportPanel() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    setError(null);
    if (from && to && from > to) {
      setError("The start date must be on or before the end date.");
      return;
    }
    setBusy(true);
    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(`/api/admin/export?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || "Couldn't create the Excel file. Please try again.");
      }
      const blob = await res.blob();
      const match = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") || "");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = match?.[1] || "skill365-report.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't create the Excel file. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      icon="table_view"
      title="Download Excel report"
      description="One Excel file with your users, buyers and orders: name, email, phone, city, state, background, age group and date & time (India time). Leave the dates empty to get everything."
    >
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick date ranges">
        {PRESETS.map((p) => {
          const [pf, pt] = p.range();
          const active = from === pf && to === pt;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setFrom(pf);
                setTo(pt);
                setError(null);
              }}
              aria-pressed={active}
              className={`px-3 py-1.5 rounded-full border font-label text-label-md transition-colors cursor-pointer ${
                active
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container-lowest text-on-surface border-outline-variant hover:border-primary"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface">From</span>
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface">To</span>
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            className={inputClass}
          />
        </label>
        <button
          type="button"
          onClick={download}
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md cursor-pointer disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            download
          </span>
          {busy ? "Preparing file..." : "Download Excel"}
        </button>
      </div>

      {error && (
        <p role="alert" className="font-body text-body-sm text-error">
          {error}
        </p>
      )}
      <p className="font-body text-body-sm text-on-surface-variant">
        Sheets inside: Summary (counts by state, city, background and age group), Users, Orders, Order items. The date
        range picks users who joined and orders placed between those days.
      </p>
    </Card>
  );
}
