"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

type Status = "checking" | "ready" | "invalid" | "done";

const inputClass =
  "w-full px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary";

export function ResetPasswordClient() {
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<Status>("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("token") || "";
    setToken(t);
    if (!t) {
      setStatus("invalid");
      setError("This reset link is incomplete. Please ask for a new one from the sign-in page.");
      return;
    }
    fetch(`/api/auth/reset-password?token=${encodeURIComponent(t)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.valid) {
          setEmail(data.email || "");
          setStatus("ready");
        } else {
          setStatus("invalid");
          setError(data.error || "This reset link has expired or was already used.");
        }
      })
      .catch(() => {
        setStatus("invalid");
        setError("We couldn't check your reset link. Please refresh the page and try again.");
      });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset your password.");
        return;
      }
      setStatus("done");
      // Remove the used code from the address bar.
      window.history.replaceState(null, "", "/reset-password");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12">
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-xl p-6 sm:p-8 shadow-sm flex flex-col gap-5">
        <div className="flex flex-col gap-1.5 text-center">
          <span className="material-symbols-outlined text-[36px] text-primary mx-auto" aria-hidden="true">
            {status === "done" ? "check_circle" : "lock_reset"}
          </span>
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
            {status === "done" ? "Password changed" : "Choose a new password"}
          </h1>
          {status === "ready" && email && (
            <p className="font-body text-body-md text-on-surface-variant">
              For <strong className="text-on-surface">{email}</strong>
            </p>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="p-3 rounded bg-error-container text-on-error-container font-body text-body-sm"
          >
            {error}
          </p>
        )}

        {status === "checking" && (
          <p className="font-body text-body-md text-on-surface-variant text-center">Checking your link...</p>
        )}

        {status === "ready" && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="new-password" className="font-label text-label-md text-on-surface">
                New password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 px-3 text-on-surface-variant hover:text-primary cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="confirm-password" className="font-label text-label-md text-on-surface">
                Type it again
              </label>
              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Saving..." : "Save new password"}
            </button>
            <p className="font-body text-body-sm text-on-surface-variant text-center">
              Changing your password signs you out on your other devices.
            </p>
          </form>
        )}

        {status === "done" && (
          <p className="font-body text-body-md text-on-surface-variant text-center">
            You can now sign in with your new password.
          </p>
        )}

        {status !== "checking" && status !== "ready" && (
          <Link
            href="/signin"
            className="py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg text-center"
          >
            {status === "done" ? "Go to sign in" : "Back to sign in"}
          </Link>
        )}
      </div>
    </div>
  );
}
