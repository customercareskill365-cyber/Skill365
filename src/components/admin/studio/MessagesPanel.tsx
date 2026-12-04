"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/providers/AppProviders";
import { Card, SmallButton } from "./fields";

interface ContactMessageItem {
  id: string;
  ticketId: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: "NEW" | "READ" | "REPLIED" | "ARCHIVED";
  adminNote: string | null;
  createdAt: string;
}

const STATUS_LABEL: Record<ContactMessageItem["status"], string> = {
  NEW: "New",
  READ: "Read",
  REPLIED: "Replied",
  ARCHIVED: "Archived",
};

const FILTERS = ["INBOX", "NEW", "REPLIED", "ARCHIVED"] as const;

export function MessagesPanel({ onUnreadChange }: { onUnreadChange?: (count: number) => void }) {
  const { showToast } = useApp();
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("INBOX");
  const [openId, setOpenId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/messages", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as { messages: ContactMessageItem[] };
        setMessages(json.messages);
      } else {
        showToast("Could not load messages", "error");
      }
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    onUnreadChange?.(messages.filter((m) => m.status === "NEW").length);
  }, [messages, onUnreadChange]);

  async function patch(id: string, data: Partial<Pick<ContactMessageItem, "status" | "adminNote">>, toast?: string) {
    const res = await fetch(`/api/admin/messages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...data } : m)));
      if (toast) showToast(toast);
    } else {
      showToast("Could not update message", "error");
    }
  }

  async function remove(id: string) {
    const res = await fetch(`/api/admin/messages/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
      showToast("Message deleted");
    } else {
      showToast("Could not delete message", "error");
    }
  }

  const visible = useMemo(
    () =>
      messages.filter((m) =>
        filter === "INBOX" ? m.status !== "ARCHIVED" : m.status === filter
      ),
    [messages, filter]
  );

  return (
    <Card
      title="Customer messages"
      icon="inbox"
      description="Everything sent from the Contact page form. Click a message to read it and reply by email."
      actions={<SmallButton icon="refresh" onClick={load}>Refresh</SmallButton>}
    >
      <div role="tablist" aria-label="Message filters" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const count =
            f === "INBOX"
              ? messages.filter((m) => m.status !== "ARCHIVED").length
              : messages.filter((m) => m.status === f).length;
          return (
            <button
              key={f}
              role="tab"
              type="button"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-full font-label text-label-md border cursor-pointer ${
                filter === f
                  ? "bg-primary text-on-primary border-primary"
                  : "border-outline-variant text-on-surface-variant hover:text-primary"
              }`}
            >
              {f === "INBOX" ? "Inbox" : STATUS_LABEL[f]} <span className="tabular-nums">({count})</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="h-40 rounded-md bg-surface-container animate-pulse" />
      ) : visible.length === 0 ? (
        <p className="p-6 text-center rounded-md border border-outline-variant font-body text-body-md text-on-surface-variant">
          No messages here.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((m) => {
            const open = openId === m.id;
            return (
              <li
                key={m.id}
                className={`rounded-md border ${
                  m.status === "NEW" ? "border-primary bg-surface-container-low" : "border-outline-variant bg-surface-container-lowest"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => {
                    setOpenId(open ? null : m.id);
                    if (!open && m.status === "NEW") patch(m.id, { status: "READ" });
                  }}
                  className="w-full flex flex-wrap items-center justify-between gap-2 p-3.5 text-left cursor-pointer"
                >
                  <span className="flex flex-col min-w-0">
                    <span className="font-label text-label-lg text-on-surface">
                      {m.status === "NEW" && <span className="inline-block w-2 h-2 rounded-full bg-primary mr-2 align-middle" />}
                      {m.name} <span className="text-on-surface-variant font-normal">· {m.topic}</span>
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant truncate max-w-[60ch]">
                      {m.message}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full border border-outline-variant font-label text-label-sm text-on-surface-variant">
                      {STATUS_LABEL[m.status]}
                    </span>
                    <span className="font-mono text-[12px] text-on-surface-variant">
                      {new Date(m.createdAt).toLocaleString()}
                    </span>
                  </span>
                </button>
                {open && (
                  <div className="px-3.5 pb-3.5 flex flex-col gap-3 border-t border-outline-variant pt-3">
                    <div className="flex flex-wrap gap-x-6 gap-y-1 font-body text-body-sm text-on-surface-variant">
                      <span>
                        From: <a className="text-primary underline" href={`mailto:${m.email}`}>{m.email}</a>
                      </span>
                      <span className="font-mono">Ticket {m.ticketId}</span>
                    </div>
                    <p className="font-body text-body-md text-on-surface whitespace-pre-wrap p-3 rounded bg-surface-container-low border border-outline-variant">
                      {m.message}
                    </p>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-md text-on-surface">Private note (only admins see this)</span>
                      <textarea
                        rows={2}
                        value={noteDraft[m.id] ?? m.adminNote ?? ""}
                        onChange={(e) => setNoteDraft((d) => ({ ...d, [m.id]: e.target.value }))}
                        onBlur={() => {
                          const v = noteDraft[m.id];
                          if (v !== undefined && v !== (m.adminNote ?? "")) patch(m.id, { adminNote: v }, "Note saved");
                        }}
                        className="rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-3 py-2 font-body text-body-md"
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.topic} [${m.ticketId}]`)}`}
                        onClick={() => patch(m.id, { status: "REPLIED" })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-container"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">reply</span>
                        Reply by email
                      </a>
                      {m.status !== "REPLIED" && (
                        <SmallButton icon="done_all" onClick={() => patch(m.id, { status: "REPLIED" }, "Marked as replied")}>
                          Mark replied
                        </SmallButton>
                      )}
                      {m.status !== "NEW" && (
                        <SmallButton icon="mark_email_unread" onClick={() => patch(m.id, { status: "NEW" }, "Marked as unread")}>
                          Mark unread
                        </SmallButton>
                      )}
                      {m.status !== "ARCHIVED" ? (
                        <SmallButton icon="archive" onClick={() => patch(m.id, { status: "ARCHIVED" }, "Archived")}>
                          Archive
                        </SmallButton>
                      ) : (
                        <SmallButton icon="unarchive" onClick={() => patch(m.id, { status: "READ" }, "Moved to inbox")}>
                          Move to inbox
                        </SmallButton>
                      )}
                      <SmallButton icon="delete" tone="danger" onClick={() => remove(m.id)}>
                        Delete
                      </SmallButton>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
