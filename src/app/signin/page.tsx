"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { UserRole } from "@prisma/client";
import { useApp } from "@/components/providers/AppProviders";

type RoleTab = "LEARNER" | "TRAINER" | "ADMIN";

const ROLE_CONFIG: Record<
  RoleTab,
  {
    label: string;
    icon: string;
    subtitle: string;
    placeholder: string;
    cta: string;
    demoEmail: string;
  }
> = {
  LEARNER: {
    label: "Learner",
    icon: "person",
    subtitle: "Access your enrolled courses, digital downloads, and live webinar seats.",
    placeholder: "learner@skill365.edu",
    cta: "Sign In as Learner",
    demoEmail: "learner@skill365.edu",
  },
  TRAINER: {
    label: "Trainer",
    icon: "co_present",
    subtitle: "Manage your course modules, live webinars, and student Q&A.",
    placeholder: "trainer@skill365.edu",
    cta: "Sign In as Trainer",
    demoEmail: "trainer@skill365.edu",
  },
  ADMIN: {
    label: "Admin",
    icon: "admin_panel_settings",
    subtitle: "Configure catalog pricing, user permissions, and platform analytics.",
    placeholder: "admin@skill365.edu",
    cta: "Sign In as Admin",
    demoEmail: "admin@skill365.edu",
  },
};

function OAuthNoticeBanner() {
  const searchParams = useSearchParams();
  const oauthNotice = searchParams.get("oauth_notice");
  const oauthError = searchParams.get("oauth_error");

  return (
    <>
      {oauthNotice && (
        <div
          role="status"
          className="p-3 rounded-md bg-surface-container-low border border-outline-variant text-on-surface font-body text-body-sm flex items-start gap-2"
        >
          <span className="material-symbols-outlined text-[18px] text-primary shrink-0" aria-hidden="true">
            info
          </span>
          <span>
            <strong className="capitalize">{oauthNotice}</strong> OAuth credentials are not configured in this prototype environment. Use email/password or the demo credentials below.
          </span>
        </div>
      )}

      {oauthError && (
        <div
          role="alert"
          className="p-3 rounded-md bg-error-container text-on-error-container font-body text-body-sm"
        >
          Unable to complete {oauthError} sign-in. Please sign in with email and password.
        </div>
      )}
    </>
  );
}

export default function SignInPage() {
  const router = useRouter();
  const { refreshUser, showToast, theme, toggleTheme } = useApp();

  const [role, setRole] = useState<RoleTab>("LEARNER");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);

  const cfg = ROLE_CONFIG[role];

  function handleRoleChange(nextRole: RoleTab) {
    setRole(nextRole);
    setError(null);
    setFeedback(null);
    if (nextRole !== "LEARNER" && mode === "signup") {
      setMode("signin");
    }
  }

  function fillDemo(targetRole: RoleTab) {
    setRole(targetRole);
    setMode("signin");
    setEmail(ROLE_CONFIG[targetRole].demoEmail);
    setPassword("Skill365!2026");
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSubmitting(true);

    try {
      if (mode === "signup") {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
          }),
        });
        const data = (await res.json()) as { redirectTo?: string; error?: string };
        if (!res.ok) {
          setError(data.error || "Could not create account");
          return;
        }
        await refreshUser();
        setFeedback("Account created! Opening your Learner workspace...");
        showToast("Welcome to Skill 365!");
        router.push(data.redirectTo || "/dashboard");
        return;
      }

      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          rememberMe,
          expectedRole: role as UserRole,
        }),
      });
      const data = (await res.json()) as { redirectTo?: string; error?: string };
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }

      await refreshUser();
      setFeedback(`Signed in as ${cfg.label}! Opening your workspace...`);
      showToast(`Signed in as ${cfg.label}`);
      router.push(data.redirectTo || "/dashboard");
    } catch {
      setError("Network error while signing in");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setForgotMsg(null);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: forgotEmail }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    setForgotMsg(data.message || data.error || "Request processed.");
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      {/* Minimal Sign In Top Header matching Stitch */}
      <header className="bg-surface-container-lowest border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-primary text-on-primary">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                school
              </span>
            </span>
            <span className="font-headline text-headline-sm text-on-surface">Skill 365</span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:text-primary cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {theme === "dark" ? "light_mode" : "dark_mode"}
              </span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:text-primary-container"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="w-full max-w-md flex flex-col gap-5">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 sm:p-8 shadow-sm flex flex-col gap-6">
            <div className="flex flex-col gap-1.5 text-center">
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
                {mode === "signup" ? "Create Learner Account" : "Sign in to Skill 365"}
              </h1>
              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                {mode === "signup"
                  ? "Join Skill 365 to track course progress, downloads, and webinar seats."
                  : cfg.subtitle}
              </p>
            </div>

            <Suspense fallback={null}>
              <OAuthNoticeBanner />
            </Suspense>

            {/* Role Switcher Tabs */}
            <div
              role="tablist"
              aria-label="Account role"
              className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-surface-container-low border border-outline-variant"
            >
              {(["LEARNER", "TRAINER", "ADMIN"] as RoleTab[]).map((tabRole) => {
                const active = role === tabRole;
                const item = ROLE_CONFIG[tabRole];
                return (
                  <button
                    key={tabRole}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => handleRoleChange(tabRole)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded transition-colors duration-state-change ease-state-change cursor-pointer ${
                      active
                        ? "bg-primary text-on-primary"
                        : "text-on-surface-variant hover:text-primary hover:bg-surface-container-lowest"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="font-label text-label-md">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded bg-error-container text-on-error-container font-body text-body-sm"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {mode === "signup" && (
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="signup-name"
                    className="font-label text-label-md text-on-surface"
                  >
                    Full Name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Taylor"
                    className="w-full px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="signin-email"
                  className="font-label text-label-md text-on-surface"
                >
                  Email Address
                </label>
                <input
                  id="signin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={cfg.placeholder}
                  className="w-full px-3.5 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="signin-password"
                    className="font-label text-label-md text-on-surface"
                  >
                    Password
                  </label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(email);
                        setForgotMsg(null);
                        setForgotOpen(true);
                      }}
                      className="font-label text-label-sm text-primary hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="signin-password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "signup" ? "Minimum 6 characters" : "Enter your password"
                    }
                    className="w-full px-3.5 py-2.5 pr-11 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-primary cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              {mode === "signin" && (
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-outline text-primary focus:ring-primary"
                  />
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Keep me signed in for 30 days
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg transition-colors duration-state-change cursor-pointer disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? "Authenticating..."
                    : mode === "signup"
                    ? "Create Learner Account"
                    : cfg.cta}
                </span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>

              {feedback && (
                <div
                  role="status"
                  className="p-3 rounded-md bg-surface-container-low border border-primary flex items-center gap-2 text-primary font-body text-body-sm"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    check_circle
                  </span>
                  <span>{feedback}</span>
                </div>
              )}
            </form>

            {role === "LEARNER" && (
              <div className="text-center font-body text-body-sm text-on-surface-variant">
                {mode === "signin" ? (
                  <>
                    New to Skill 365?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signup");
                        setError(null);
                      }}
                      className="font-label text-primary hover:underline cursor-pointer"
                    >
                      Create a Learner Account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signin");
                        setError(null);
                      }}
                      className="font-label text-primary hover:underline cursor-pointer"
                    >
                      Sign In instead
                    </button>
                  </>
                )}
              </div>
            )}

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-outline-variant" />
              <span className="shrink mx-3 font-body text-body-sm text-on-surface-variant">
                or continue with
              </span>
              <div className="flex-grow border-t border-outline-variant" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/api/auth/oauth/google";
                }}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low font-label text-label-md transition-colors cursor-pointer"
              >
                <span className="font-bold text-primary">G</span>
                <span>Google</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/api/auth/oauth/linkedin";
                }}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low font-label text-label-md transition-colors cursor-pointer"
              >
                <span className="font-bold text-primary">in</span>
                <span>LinkedIn</span>
              </button>
            </div>
          </div>

          {/* Quick Prototype Demo Credentials Helper */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                  key
                </span>
                Prototype Demo Credentials
              </span>
              <span className="font-mono text-[11px] text-on-surface-variant">
                Pass: Skill365!2026
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["LEARNER", "TRAINER", "ADMIN"] as RoleTab[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => fillDemo(r)}
                  className="py-1.5 px-2 rounded bg-surface-container-lowest border border-outline-variant hover:border-primary font-label text-label-sm text-primary cursor-pointer"
                >
                  Fill {ROLE_CONFIG[r].label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Reset Password
              </h2>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="text-on-surface-variant hover:text-primary cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">
              Enter your account email to receive reset instructions.
            </p>
            <form onSubmit={handleForgotSubmit} className="flex flex-col gap-3">
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="learner@skill365.edu"
                className="w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary"
              />
              {forgotMsg && (
                <p className="p-3 rounded bg-surface-container-low border border-outline-variant font-body text-body-sm text-on-surface">
                  {forgotMsg}
                </p>
              )}
              <button
                type="submit"
                className="py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-lg cursor-pointer"
              >
                Send Reset Link
              </button>
            </form>
          </div>
        </div>
      )}

      <footer className="py-4 px-6 border-t border-outline-variant bg-surface-container-lowest text-center flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl mx-auto w-full">
        <span className="font-body text-body-sm text-on-surface-variant">
          © 2026 Skill 365. All rights reserved.
        </span>
        <span className="font-body text-body-sm text-on-surface-variant">
          Need help? hello@skill365.edu
        </span>
      </footer>
    </div>
  );
}
