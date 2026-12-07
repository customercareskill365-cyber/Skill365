import { z } from "zod";

/** Indian states and union territories, for the checkout "State" dropdown. */
export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export const BUYER_BACKGROUNDS = [
  { value: "WORKING_PROFESSIONAL", label: "Working professional" },
  { value: "STUDENT", label: "Student" },
  { value: "FREELANCER", label: "Freelancer" },
] as const;

export const AGE_RANGES = ["Under 18", "18-24", "25-34", "35-44", "45-54", "55+"] as const;

export type BuyerBackground = (typeof BUYER_BACKGROUNDS)[number]["value"];

/**
 * Turns what people type ("98765 43210", "+91-9876543210", "09876543210")
 * into "+919876543210". Returns null when it isn't a valid Indian mobile.
 */
export function normalizeIndianMobile(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return `+91${digits}`;
}

/** Shows "+919876543210" as "98765 43210" inside the +91 input. */
export function phoneForInput(stored: string | null | undefined): string {
  if (!stored) return "";
  const digits = stored.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  return digits.length === 10 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;
}

export const buyerDetailsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name")
    .max(80, "Full name must be 80 characters or fewer"),
  phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const normalized = normalizeIndianMobile(v);
      if (!normalized) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please enter a valid 10-digit Indian mobile number",
        });
        return z.NEVER;
      }
      return normalized;
    }),
  city: z
    .string()
    .trim()
    .min(2, "Please enter your city")
    .max(60, "City must be 60 characters or fewer"),
  state: z.enum(INDIAN_STATES, {
    errorMap: () => ({ message: "Please choose your state" }),
  }),
  background: z.enum(
    BUYER_BACKGROUNDS.map((b) => b.value) as [BuyerBackground, ...BuyerBackground[]],
    { errorMap: () => ({ message: "Please tell us if you're a working professional, student or freelancer" }) }
  ),
  ageRange: z
    .union([z.enum(AGE_RANGES), z.literal(""), z.null()])
    .optional()
    .transform((v) => (v ? v : null)),
});

export type BuyerDetailsInput = z.input<typeof buyerDetailsSchema>;
export type BuyerDetails = z.output<typeof buyerDetailsSchema>;

/** What the checkout form keeps in its state (all strings, phone without +91). */
export interface BuyerFormValues {
  fullName: string;
  phone: string;
  city: string;
  state: string;
  background: string;
  ageRange: string;
}

export const EMPTY_BUYER_FORM: BuyerFormValues = {
  fullName: "",
  phone: "",
  city: "",
  state: "",
  background: "",
  ageRange: "",
};
