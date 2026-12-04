"use client";

import React, { useEffect, useState } from "react";
import { useApp } from "@/components/providers/AppProviders";

const CONTACT_TOPICS = [
  "Course Inquiry",
  "Team & Bulk Licenses",
  "Custom Bundle",
  "Technical Support",
  "Become a Trainer",
] as const;

interface ContactSuccess {
  ticketId: string;
  message: string;
}

export function ContactFormClient() {
  const { user, showToast } = useApp();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<string>(CONTACT_TOPICS[0]);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<ContactSuccess | null>(null);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
    }
  }, [user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        ticketId?: string;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.ticketId || !data.message) {
        setError(data.error || "Unable to send your message right now. Please try again.");
        return;
      }

      setSuccess({
        ticketId: data.ticketId,
        message: data.message,
      });
      setMessage("");
      showToast(`Message received · Ticket ${data.ticketId}`);
    } catch {
      setError("Network error while sending your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setSuccess(null);
    setError(null);
    setMessage("");
    setTopic(CONTACT_TOPICS[0]);
  }

  if (success) {
    return (
      <section
        role="status"
        aria-live="polite"
        className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-6"
      >
        <div className="flex items-start gap-4">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-container-low border border-outline-variant text-primary shrink-0">
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
              check_circle
            </span>
          </span>
          <div className="flex flex-col gap-1.5">
            <h2 className="font-headline text-headline-md text-on-surface">
              Message Received
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant text-pretty">
              {success.message}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-surface-container-low border border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              Support Ticket ID
            </span>
            <span className="font-mono text-mono-md font-semibold text-primary tabular-nums">
              {success.ticketId}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-primary">
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              schedule
            </span>
            Reply &lt; 24 hours
          </span>
        </div>

        <div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 font-label text-label-lg transition-colors duration-state-change ease-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              edit_note
            </span>
            <span>Send Another Message</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-surface-container-lowest border border-outline-variant rounded-lg p-6 sm:p-8 shadow-sm flex flex-col gap-6">
      <div className="flex flex-col gap-1.5 pb-4 border-b border-outline-variant">
        <h2 className="font-headline text-headline-md text-on-surface">
          Send Us a Message
        </h2>
        <p className="font-body text-body-md text-on-surface-variant">
          Tell us what you are building or learning and our team will follow up within 24 hours.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded bg-error-container text-on-error-container font-body text-body-sm flex items-start gap-2"
        >
          <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
            error
          </span>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="contact-name"
              className="font-label text-label-md text-on-surface"
            >
              Full Name
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jordan Taylor"
              className="w-full px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="contact-email"
              className="font-label text-label-md text-on-surface"
            >
              Email Address
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jordan@company.com"
              className="w-full px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="contact-topic"
            className="font-label text-label-md text-on-surface"
          >
            Topic
          </label>
          <select
            id="contact-topic"
            name="topic"
            required
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
          >
            {CONTACT_TOPICS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="contact-message"
            className="font-label text-label-md text-on-surface"
          >
            Message
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={5}
            required
            minLength={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share your questions about courses, team seats, custom bundles, or account access..."
            className="w-full px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex items-center justify-between flex-wrap gap-4 pt-1">
          <span className="font-body text-body-sm text-on-surface-variant">
            Typical response time: under 24 hours
          </span>
          <button
            type="submit"
            disabled={submitting}
            aria-busy={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-primary text-on-primary hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 font-label text-label-lg transition-colors duration-state-change ease-state-change cursor-pointer disabled:opacity-60"
          >
            <span>{submitting ? "Sending Message..." : "Send Message"}</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {submitting ? "hourglass_top" : "send"}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}
