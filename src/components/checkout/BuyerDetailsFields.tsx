"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { AuthUser } from "@/components/providers/AppProviders";
import {
  AGE_RANGES,
  BUYER_BACKGROUNDS,
  EMPTY_BUYER_FORM,
  INDIAN_STATES,
  normalizeIndianMobile,
  phoneForInput,
  type BuyerFormValues,
} from "@/lib/buyer-details";

interface SavedBuyerDetails {
  fullName: string;
  phone: string;
  city: string;
  state: string;
  background: string;
  ageRange: string | null;
}

/**
 * Keeps the checkout buyer form's values. Prefills from the learner's saved
 * details (repeat buyers) or, the first time, from their account name.
 */
export function useBuyerDetails(user: AuthUser | null) {
  const [values, setValues] = useState<BuyerFormValues>(EMPTY_BUYER_FORM);
  const [hasSaved, setHasSaved] = useState(false);

  useEffect(() => {
    if (!user) return;
    setValues((prev) => ({ ...prev, fullName: prev.fullName || user.name }));

    let cancelled = false;
    fetch("/api/account/buyer-details", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { buyerDetails: SavedBuyerDetails | null } | null) => {
        const saved = data?.buyerDetails;
        if (cancelled || !saved) return;
        setHasSaved(true);
        // Only fill boxes the learner hasn't started typing in.
        setValues((prev) => ({
          fullName: prev.fullName && prev.fullName !== user.name ? prev.fullName : saved.fullName,
          phone: prev.phone || phoneForInput(saved.phone),
          city: prev.city || saved.city,
          state: prev.state || saved.state,
          background: prev.background || saved.background,
          ageRange: prev.ageRange || saved.ageRange || "",
        }));
      })
      .catch(() => {
        // Offline or not signed in: the learner just types their details.
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  /** Body to send to /api/checkout as `buyer`. */
  function toPayload() {
    return {
      fullName: values.fullName.trim(),
      phone: values.phone.trim(),
      city: values.city.trim(),
      state: values.state,
      background: values.background,
      ageRange: values.ageRange || null,
    };
  }

  /** Same checks as the server, so mistakes show before anything is sent. */
  function validate(): string | null {
    if (values.fullName.trim().length < 2) return "Please enter your full name";
    if (!normalizeIndianMobile(values.phone)) return "Please enter a valid 10-digit Indian mobile number";
    if (values.city.trim().length < 2) return "Please enter your city";
    if (!values.state) return "Please choose your state";
    if (!values.background) return "Please tell us if you're a working professional, student or freelancer";
    return null;
  }

  return { values, setValues, hasSaved, toPayload, validate };
}

const inputClass =
  "w-full rounded border-outline-variant bg-surface-container-lowest text-on-surface font-body text-body-md focus:border-primary focus:ring-primary";
const labelClass = "font-label text-label-md text-on-surface";

interface BuyerDetailsFieldsProps {
  idPrefix: string;
  user: AuthUser | null;
  values: BuyerFormValues;
  onChange: (next: BuyerFormValues) => void;
  hasSaved: boolean;
}

export function BuyerDetailsFields({ idPrefix, user, values, onChange, hasSaved }: BuyerDetailsFieldsProps) {
  const set = (key: keyof BuyerFormValues) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => onChange({ ...values, [key]: e.target.value });

  const id = (name: string) => `${idPrefix}-${name}`;
  const phoneTyped = values.phone.trim().length > 0;
  const phoneOk = !phoneTyped || normalizeIndianMobile(values.phone) !== null;

  if (!user) {
    return (
      <div className="p-4 rounded-md bg-surface-container-low border border-outline-variant flex flex-col gap-3">
        <p className="font-body text-body-sm text-on-surface-variant">
          Please sign in or create a free account to buy. Your purchases are saved to your account.
        </p>
        <Link
          href="/signin"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-md"
        >
          Sign in to continue
        </Link>
      </div>
    );
  }

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="font-title text-title-md text-on-surface mb-1">Your details</legend>
      {hasSaved && (
        <p className="font-body text-body-sm text-on-surface-variant -mt-2">
          We filled in the details you used last time. Change anything that&apos;s different.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor={id("name")} className={labelClass}>
          Full name
        </label>
        <input
          id={id("name")}
          type="text"
          required
          autoComplete="name"
          maxLength={80}
          value={values.fullName}
          onChange={set("fullName")}
          placeholder="Your full name"
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className={labelClass}>Email</span>
        <p className="px-3 py-2 rounded bg-surface-container-low border border-outline-variant font-body text-body-md text-on-surface-variant break-all">
          {user.email}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={id("phone")} className={labelClass}>
          Mobile number
        </label>
        <div className="flex items-stretch">
          <span className="inline-flex items-center px-3 rounded-l border border-r-0 border-outline-variant bg-surface-container-low font-body text-body-md text-on-surface-variant">
            +91
          </span>
          <input
            id={id("phone")}
            type="tel"
            inputMode="numeric"
            required
            autoComplete="tel-national"
            maxLength={16}
            value={values.phone}
            onChange={set("phone")}
            placeholder="98765 43210"
            aria-invalid={!phoneOk}
            aria-describedby={id("phone-help")}
            className={`${inputClass} rounded-l-none`}
          />
        </div>
        <span
          id={id("phone-help")}
          className={`font-body text-body-sm ${phoneOk ? "text-on-surface-variant" : "text-error"}`}
        >
          {phoneOk ? "10-digit Indian mobile number" : "That doesn't look like a 10-digit Indian mobile number"}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id("city")} className={labelClass}>
            City
          </label>
          <input
            id={id("city")}
            type="text"
            required
            autoComplete="address-level2"
            maxLength={60}
            value={values.city}
            onChange={set("city")}
            placeholder="e.g. Pune"
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id("state")} className={labelClass}>
            State
          </label>
          <select
            id={id("state")}
            required
            autoComplete="address-level1"
            value={values.state}
            onChange={set("state")}
            className={inputClass}
          >
            <option value="">Choose your state</option>
            {INDIAN_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5" role="radiogroup" aria-labelledby={id("bg-label")}>
        <span id={id("bg-label")} className={labelClass}>
          I am a
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {BUYER_BACKGROUNDS.map((b) => (
            <label
              key={b.value}
              className={`flex items-center gap-2 px-3 py-2 rounded border cursor-pointer font-body text-body-sm ${
                values.background === b.value
                  ? "border-primary bg-surface-container-low text-on-surface"
                  : "border-outline-variant text-on-surface-variant hover:border-primary"
              }`}
            >
              <input
                type="radio"
                name={id("background")}
                value={b.value}
                required
                checked={values.background === b.value}
                onChange={set("background")}
                className="text-primary focus:ring-primary"
              />
              {b.label}
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={id("age")} className={labelClass}>
          Age group <span className="text-on-surface-variant font-normal">(optional)</span>
        </label>
        <select id={id("age")} value={values.ageRange} onChange={set("ageRange")} className={inputClass}>
          <option value="">Prefer not to say</option>
          {AGE_RANGES.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  );
}
