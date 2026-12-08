"use client";

import React, { useId, useState } from "react";
import { contrastRatio } from "@/lib/site-settings-schema";
import { MediaLibrary } from "./MediaLibrary";

// ── Layout helpers ───────────────────────────────────────────────────────────

export function Card({
  title,
  description,
  icon,
  actions,
  children,
}: {
  title: string;
  description?: string;
  icon?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 sm:p-6 shadow-sm flex flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          {icon && (
            <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-surface-container-low text-primary shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {icon}
              </span>
            </span>
          )}
          <div className="flex flex-col gap-0.5 min-w-0">
            <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
            {description && (
              <p className="font-body text-body-md text-on-surface-variant text-pretty">{description}</p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children}
    </section>
  );
}

export function FieldGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{children}</div>;
}

const inputClass =
  "w-full rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-3 py-2 font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary";

function Label({ htmlFor, label, help }: { htmlFor: string; label: string; help?: string }) {
  return (
    <span className="flex flex-col gap-0.5">
      <label htmlFor={htmlFor} className="font-label text-label-md text-on-surface">
        {label}
      </label>
      {help && <span className="font-body text-body-sm text-on-surface-variant">{help}</span>}
    </span>
  );
}

export function TextField({
  label,
  value,
  onChange,
  help,
  placeholder,
  maxLength = 200,
  wide,
  list,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  help?: string;
  placeholder?: string;
  maxLength?: number;
  wide?: boolean;
  list?: string;
}) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${wide ? "md:col-span-2" : ""}`}>
      <Label htmlFor={id} label={label} help={help} />
      <input
        id={id}
        type="text"
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        list={list}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
    </div>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  help,
  rows = 3,
  maxLength = 5000,
  wide = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  help?: string;
  rows?: number;
  maxLength?: number;
  wide?: boolean;
}) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${wide ? "md:col-span-2" : ""}`}>
      <Label htmlFor={id} label={label} help={help} />
      <textarea
        id={id}
        rows={rows}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} resize-y`}
      />
    </div>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  help,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  help?: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} label={label} help={help} />
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className={inputClass}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 p-3.5 rounded-md bg-surface-container-low border border-outline-variant">
      <span className="flex flex-col gap-0.5">
        <label htmlFor={id} className="font-label text-label-lg text-on-surface cursor-pointer">
          {label}
        </label>
        {description && <span className="font-body text-body-sm text-on-surface-variant">{description}</span>}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-11 h-6 rounded-full transition-colors cursor-pointer ${
          checked ? "bg-primary" : "bg-outline"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : ""
          }`}
        />
        <span className="sr-only">{checked ? "On" : "Off"}</span>
      </button>
    </div>
  );
}

export function ColorField({
  label,
  value,
  onChange,
  help,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  help?: string;
}) {
  const id = useId();
  const [textValue, setTextValue] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setTextValue(value);
  }
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} label={label} help={help} />
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} color picker`}
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="w-11 h-10 shrink-0 rounded border border-outline-variant bg-surface-container-lowest p-0.5 cursor-pointer"
        />
        <input
          id={id}
          type="text"
          value={textValue}
          maxLength={7}
          onChange={(e) => {
            const next = e.target.value.trim();
            setTextValue(next);
            if (/^#[0-9a-fA-F]{6}$/.test(next)) onChange(next.toUpperCase());
          }}
          className={`${inputClass} font-mono uppercase`}
        />
      </div>
    </div>
  );
}

export function ContrastBadge({ fg, bg, label }: { fg: string; bg: string; label: string }) {
  const ratio = contrastRatio(fg, bg);
  const ok = ratio >= 4.5;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-label text-label-sm border ${
        ok
          ? "bg-surface-container-low text-on-surface border-outline-variant"
          : "bg-error-container text-on-error-container border-transparent"
      }`}
    >
      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
        {ok ? "check_circle" : "warning"}
      </span>
      {label}: {ratio.toFixed(1)}:1 {ok ? "easy to read" : "hard to read"}
    </span>
  );
}

// ── Links & icons ────────────────────────────────────────────────────────────

export const SITE_LINK_SUGGESTIONS = [
  { href: "/", label: "Home page" },
  { href: "/#courses", label: "Home › Courses" },
  { href: "/#products", label: "Home › Digital products" },
  { href: "/#webinars", label: "Home › Webinars" },
  { href: "/contact", label: "Contact page" },
  { href: "/signin", label: "Sign in" },
  { href: "/dashboard", label: "Learner dashboard" },
  { href: "/account", label: "Account & orders" },
  { href: "/checkout", label: "Checkout" },
];

export function LinkSuggestions({ id, extra = [] }: { id: string; extra?: { href: string; label: string }[] }) {
  return (
    <datalist id={id}>
      {[...SITE_LINK_SUGGESTIONS, ...extra].map((s) => (
        <option key={s.href} value={s.href}>
          {s.label}
        </option>
      ))}
    </datalist>
  );
}

export const COMMON_ICONS = [
  "school", "menu_book", "inventory_2", "video_camera_front", "mail", "home", "info", "help",
  "login", "person", "shopping_cart", "storefront", "star", "workspace_premium", "rocket_launch",
  "lightbulb", "auto_awesome", "bolt", "favorite", "groups", "event", "call", "public", "link",
  "description", "article", "campaign", "local_offer", "redeem", "support_agent",
];

export function IconField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const listId = `${id}-icons`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} label={label} help="Pick from the list or type any Material Symbols icon name" />
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded bg-surface-container-low border border-outline-variant text-primary">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {value || "link"}
          </span>
        </span>
        <input
          id={id}
          list={listId}
          value={value}
          maxLength={60}
          onChange={(e) => onChange(e.target.value.trim().toLowerCase().replace(/\s+/g, "_"))}
          className={inputClass}
        />
        <datalist id={listId}>
          {COMMON_ICONS.map((icon) => (
            <option key={icon} value={icon} />
          ))}
        </datalist>
      </div>
    </div>
  );
}

// ── Pictures ─────────────────────────────────────────────────────────────────

export function ImageField({
  label,
  value,
  onChange,
  help,
  wide,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  help?: string;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`flex flex-col gap-1.5 ${wide ? "md:col-span-2" : ""}`}>
      <span className="flex flex-col gap-0.5">
        <span className="font-label text-label-md text-on-surface">{label}</span>
        {help && <span className="font-body text-body-sm text-on-surface-variant">{help}</span>}
      </span>
      <div className="flex items-center gap-3 p-3 rounded-md bg-surface-container-low border border-outline-variant">
        <div className="w-20 h-14 shrink-0 rounded bg-surface-container-lowest border border-outline-variant overflow-hidden flex items-center justify-center">
          {value ? (
            <img src={value} alt="" className="w-full h-full object-contain" />
          ) : (
            <span className="material-symbols-outlined text-[22px] text-on-surface-variant" aria-hidden="true">
              image
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              photo_library
            </span>
            {value ? "Change picture" : "Choose picture"}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-outline-variant text-on-surface-variant font-label text-label-md hover:text-error hover:border-error cursor-pointer"
            >
              Remove
            </button>
          )}
        </div>
      </div>
      {open && (
        <Modal title="Choose a picture" onClose={() => setOpen(false)}>
          <MediaLibrary
            pickMode
            onPick={(url) => {
              onChange(url);
              setOpen(false);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-surface border border-outline-variant rounded-lg shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-3 bg-surface-container-lowest border-b border-outline-variant">
          <h2 className="font-headline text-headline-sm text-on-surface">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex items-center justify-center w-9 h-9 rounded hover:bg-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

// ── Drag & drop list ─────────────────────────────────────────────────────────

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * Reorder by dragging the ⋮⋮ handle (mouse) or with the arrow buttons
 * (touch screens and keyboards).
 */
export function SortableList<T extends { id: string }>({
  items,
  onReorder,
  renderItem,
  itemLabel,
}: {
  items: T[];
  onReorder: (next: T[]) => void;
  renderItem: (item: T, index: number) => React.ReactNode;
  itemLabel: (item: T) => string;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const reset = () => {
    setDragIndex(null);
    setOverIndex(null);
  };

  return (
    <ul className="flex flex-col gap-2">
      {items.map((item, index) => {
        const isOver = overIndex === index && dragIndex !== null && dragIndex !== index;
        return (
          <li
            key={item.id}
            onDragOver={(e) => {
              if (dragIndex === null) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (overIndex !== index) setOverIndex(index);
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragIndex !== null) onReorder(moveItem(items, dragIndex, index));
              reset();
            }}
            onDragEnd={reset}
            className={`flex items-stretch gap-2 rounded-md border bg-surface-container-lowest transition-shadow ${
              isOver ? "border-primary ring-2 ring-primary" : "border-outline-variant"
            } ${dragIndex === index ? "opacity-50" : ""}`}
          >
            <div className="flex flex-col items-center justify-center gap-0.5 px-1 py-1 border-r border-outline-variant bg-surface-container-low rounded-l-md">
              <button
                type="button"
                aria-label={`Move ${itemLabel(item)} up`}
                disabled={index === 0}
                onClick={() => onReorder(moveItem(items, index, index - 1))}
                className="inline-flex items-center justify-center w-7 h-6 rounded text-on-surface-variant hover:text-primary disabled:opacity-30 cursor-pointer disabled:cursor-default"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  keyboard_arrow_up
                </span>
              </button>
              <span
                title="Drag to reorder"
                draggable
                onDragStart={(e) => {
                  setDragIndex(index);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", item.id);
                  // Show the whole row as the drag picture, not just the handle.
                  const row = e.currentTarget.closest("li");
                  if (row) e.dataTransfer.setDragImage(row, 24, 24);
                }}
                className="inline-flex items-center justify-center w-7 h-6 text-on-surface-variant cursor-grab active:cursor-grabbing"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  drag_indicator
                </span>
              </span>
              <button
                type="button"
                aria-label={`Move ${itemLabel(item)} down`}
                disabled={index === items.length - 1}
                onClick={() => onReorder(moveItem(items, index, index + 1))}
                className="inline-flex items-center justify-center w-7 h-6 rounded text-on-surface-variant hover:text-primary disabled:opacity-30 cursor-pointer disabled:cursor-default"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  keyboard_arrow_down
                </span>
              </button>
            </div>
            <div className="flex-1 min-w-0 py-2.5 pr-3">{renderItem(item, index)}</div>
          </li>
        );
      })}
    </ul>
  );
}

export function SmallButton({
  onClick,
  icon,
  children,
  tone = "default",
  disabled,
  title,
}: {
  onClick: () => void;
  icon?: string;
  children?: React.ReactNode;
  tone?: "default" | "primary" | "danger";
  disabled?: boolean;
  title?: string;
}) {
  const tones = {
    default: "border border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary",
    primary: "bg-primary text-on-primary hover:bg-primary-container border border-primary",
    danger: "border border-outline-variant text-on-surface-variant hover:text-error hover:border-error",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={!children ? title : undefined}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 px-2.5 py-1.5 rounded font-label text-label-md transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default ${tones[tone]}`}
    >
      {icon && (
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </button>
  );
}
