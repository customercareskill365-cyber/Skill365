/**
 * Site Editor settings — shared by the server, the public site and the Admin editor.
 * Everything the Admin can change without code lives in one `SiteSettings` object.
 * This file has no server-only imports so client components can use it too.
 */
import { z } from "zod";

// ── Building blocks ──────────────────────────────────────────────────────────

const hex = z
  .string()
  .trim()
  .regex(/^#([0-9a-fA-F]{6})$/, "Colors must look like #1A2B3C");

/** Links may be site paths (/contact, /#courses), https URLs, mailto: or tel:. */
const href = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => v === "" || /^(\/|#|https?:\/\/|mailto:|tel:)/i.test(v),
    "Links must start with /, #, https://, mailto: or tel:"
  );

/** Image sources: uploaded media (/api/media/...), bundled images, or https URLs. */
const imageSrc = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === "" || /^(\/|https:\/\/)/i.test(v), "Images must be uploaded or start with https://");

const shortText = z.string().max(200);
const longText = z.string().max(5000);

export const colorSetSchema = z.object({
  primary: hex,
  onPrimary: hex,
  primaryContainer: hex,
  secondary: hex,
  tertiary: hex,
  tertiaryContainer: hex,
  background: hex,
  card: hex,
  softSurface: hex,
  text: hex,
  mutedText: hex,
  border: hex,
});
export type ColorSet = z.infer<typeof colorSetSchema>;

export const FONT_CHOICES = [
  "Wix Madefor Display",
  "Instrument Sans",
  "Inter",
  "Poppins",
  "Montserrat",
  "Roboto",
  "Open Sans",
  "Lato",
  "Nunito",
  "Playfair Display",
  "Merriweather",
  "DM Sans",
  "Space Grotesk",
  "Outfit",
] as const;

export const navLinkSchema = z.object({
  id: z.string().min(1).max(60),
  label: shortText.min(1, "Every menu link needs a label"),
  href: href.refine((v) => v !== "", "Every menu link needs a destination"),
  icon: z.string().max(60).default("link"),
  visible: z.boolean().default(true),
  newTab: z.boolean().default(false),
});
export type NavLink = z.infer<typeof navLinkSchema>;

export const SECTION_TYPES = [
  "hero",
  "courses",
  "products",
  "webinars",
  "text",
  "image",
  "cta",
  "stats",
  "faq",
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export const sectionSchema = z.object({
  id: z.string().min(1).max(60),
  type: z.enum(SECTION_TYPES),
  visible: z.boolean().default(true),
  data: z.record(z.string(), z.unknown()).default({}),
});
export type PageSection = z.infer<typeof sectionSchema>;

const faqItemSchema = z.object({ question: shortText, answer: longText });

export const siteSettingsSchema = z.object({
  branding: z.object({
    siteName: shortText.min(1, "Site name cannot be empty"),
    tagline: shortText,
    logoUrl: imageSrc,
    logoIcon: z.string().max(60),
    showSiteNameNextToLogo: z.boolean(),
    logoHeight: z.number().int().min(20).max(80),
    faviconUrl: imageSrc,
    footerAbout: longText,
    copyright: shortText,
    contactEmail: z.string().trim().max(200),
    whatsappNumber: z.string().trim().max(40),
    socials: z.object({
      linkedin: href,
      instagram: href,
      facebook: href,
      youtube: href,
      x: href,
    }),
  }),
  appearance: z.object({
    light: colorSetSchema,
    dark: colorSetSchema,
    headingFont: z.enum(FONT_CHOICES),
    bodyFont: z.enum(FONT_CHOICES),
    cornerStyle: z.enum(["sharp", "soft", "rounded", "pill"]),
    defaultTheme: z.enum(["light", "dark", "system"]),
    footerStyle: z.enum(["brand", "dark", "light"]),
  }),
  homepage: z.object({
    sections: z.array(sectionSchema).max(40),
  }),
  navigation: z.object({
    header: z.array(navLinkSchema).max(12),
    footerHeading: shortText,
    footer: z.array(navLinkSchema).max(20),
  }),
  customer: z.object({
    allowSignup: z.boolean(),
    showThemeToggle: z.boolean(),
    showMascot: z.boolean(),
    showInstallPrompt: z.boolean(),
    showMobileBottomNav: z.boolean(),
    announcement: z.object({
      enabled: z.boolean(),
      text: shortText,
      linkLabel: shortText,
      linkHref: href,
      style: z.enum(["primary", "accent", "neutral"]),
      dismissible: z.boolean(),
    }),
    contactTopics: z.array(shortText.min(1)).min(1, "Keep at least one contact topic").max(15),
    contactPage: z.object({
      badge: shortText,
      heading: shortText,
      intro: longText,
      responseTime: shortText,
      faqs: z.array(faqItemSchema).max(15),
    }),
  }),
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

// ── Defaults (match the original hand-built site exactly) ────────────────────

export const DEFAULT_LIGHT: ColorSet = {
  primary: "#1F45B5",
  onPrimary: "#FFFFFF",
  primaryContainer: "#183A99",
  secondary: "#52525B",
  tertiary: "#9A3412",
  tertiaryContainer: "#C2410C",
  background: "#FFFFFF",
  card: "#FFFFFF",
  softSurface: "#F5F5F4",
  text: "#18181B",
  mutedText: "#52525B",
  border: "#E4E4E7",
};

export const DEFAULT_DARK: ColorSet = {
  primary: "#9DB2F5",
  onPrimary: "#0B1B4D",
  primaryContainer: "#B9C9F8",
  secondary: "#A1A1AA",
  tertiary: "#FDBA74",
  tertiaryContainer: "#9A3412",
  background: "#121214",
  card: "#18181B",
  softSurface: "#1C1C20",
  text: "#ECECEE",
  mutedText: "#A1A1AA",
  border: "#2E2E33",
};

/** The palette the site shipped with before Dec 2026; treated as "untouched" and upgraded. */
const LEGACY_LIGHT: ColorSet = {
  primary: "#0037B0",
  onPrimary: "#FFFFFF",
  primaryContainer: "#1D4ED8",
  secondary: "#4D5B94",
  tertiary: "#7F2500",
  tertiaryContainer: "#A73400",
  background: "#FAF8FF",
  card: "#FFFFFF",
  softSurface: "#F3F2FE",
  text: "#1A1B23",
  mutedText: "#434655",
  border: "#C4C5D7",
};

const LEGACY_DARK: ColorSet = {
  primary: "#B7C4FF",
  onPrimary: "#002682",
  primaryContainer: "#1D4ED8",
  secondary: "#B7C4FF",
  tertiary: "#FFB59C",
  tertiaryContainer: "#A73400",
  background: "#11131B",
  card: "#0C0E16",
  softSurface: "#1A1B23",
  text: "#E2E1ED",
  mutedText: "#C4C5D7",
  border: "#434655",
};

function sameColors(a: ColorSet, b: ColorSet): boolean {
  return (Object.keys(b) as (keyof ColorSet)[]).every((k) => a[k].toUpperCase() === b[k].toUpperCase());
}

export const DEFAULT_SECTIONS: PageSection[] = [
  {
    id: "hero",
    type: "hero",
    visible: true,
    data: {
      badge: "",
      title: "Practical AI and tech skills you can use at work.",
      subtitle:
        "Recorded courses, ready-made templates and live sessions for working professionals, students and freelancers.",
      primaryLabel: "Browse courses",
      primaryHref: "#courses",
      secondaryLabel: "Templates and prompts",
      secondaryHref: "#products",
      visual: "3d",
      imageUrl: "/images/hero-learning.jpg",
      imageAlt: "A Skill 365 lesson",
      cardTitle: "",
      cardSubtitle: "",
      cardTag: "",
      stats: [
        { value: "18,400+", label: "Active learners" },
        { value: "4.9 / 5", label: "Course rating" },
        { value: "40+", label: "Templates & kits" },
      ],
    },
  },
  {
    id: "courses",
    type: "courses",
    visible: true,
    data: {
      heading: "Courses",
      subheading:
        "Recorded video lessons with the project files used in each one.",
    },
  },
  {
    id: "products",
    type: "products",
    visible: true,
    data: {
      heading: "Templates and prompts",
      subheading: "Download right after purchase. Bundles cost less than buying each item.",
    },
  },
  {
    id: "webinars",
    type: "webinars",
    visible: true,
    data: {
      heading: "Live sessions",
      subheading: "Join live, ask questions, and watch the recording later.",
    },
  },
];

export const DEFAULT_SETTINGS: SiteSettings = {
  branding: {
    siteName: "Skill 365",
    tagline: "Courses, templates and live sessions",
    logoUrl: "",
    logoIcon: "school",
    showSiteNameNextToLogo: true,
    logoHeight: 44,
    faviconUrl: "",
    footerAbout:
      "Practical courses, templates and live sessions on AI and tech skills.",
    copyright: "© 2026 Skill 365. All rights reserved.",
    contactEmail: "hello@skill365.edu",
    whatsappNumber: "+1 (555) 019-2834",
    socials: {
      linkedin: "https://linkedin.com/company/skill365",
      instagram: "https://instagram.com/skill365",
      facebook: "https://facebook.com/skill365",
      youtube: "",
      x: "",
    },
  },
  appearance: {
    light: DEFAULT_LIGHT,
    dark: DEFAULT_DARK,
    headingFont: "Wix Madefor Display",
    bodyFont: "Instrument Sans",
    cornerStyle: "soft",
    defaultTheme: "light",
    footerStyle: "dark",
  },
  homepage: { sections: DEFAULT_SECTIONS },
  navigation: {
    header: [
      { id: "nav-courses", label: "Courses", href: "/#courses", icon: "menu_book", visible: true, newTab: false },
      { id: "nav-products", label: "Templates", href: "/#products", icon: "inventory_2", visible: true, newTab: false },
      { id: "nav-webinars", label: "Live sessions", href: "/#webinars", icon: "video_camera_front", visible: true, newTab: false },
      { id: "nav-contact", label: "Contact", href: "/contact", icon: "mail", visible: true, newTab: false },
    ],
    footerHeading: "Platform",
    footer: [
      { id: "ft-courses", label: "Courses", href: "/#courses", icon: "menu_book", visible: true, newTab: false },
      { id: "ft-products", label: "Templates", href: "/#products", icon: "inventory_2", visible: true, newTab: false },
      { id: "ft-webinars", label: "Live sessions", href: "/#webinars", icon: "video_camera_front", visible: true, newTab: false },
      { id: "ft-contact", label: "Contact", href: "/contact", icon: "mail", visible: true, newTab: false },
      { id: "ft-signin", label: "Sign in", href: "/signin", icon: "login", visible: true, newTab: false },
    ],
  },
  customer: {
    allowSignup: true,
    showThemeToggle: true,
    showMascot: false,
    showInstallPrompt: true,
    showMobileBottomNav: true,
    announcement: {
      enabled: false,
      text: "New: AI Workflow Automation cohort starts next week!",
      linkLabel: "See courses",
      linkHref: "/#courses",
      style: "primary",
      dismissible: true,
    },
    contactTopics: [
      "A course",
      "A purchase or payment",
      "My account",
      "Something is broken",
      "Teaching with Skill 365",
    ],
    contactPage: {
      badge: "",
      heading: "Contact us",
      intro:
        "Questions about a course, a purchase or your account? Send a message and we will reply by email.",
      responseTime: "",
      faqs: [
        {
          question: "How can employers verify my certificate?",
          answer:
            "Completing 100% of a recorded course issues a unique credential code (S365-CERT-...) with a public verification page ready to share or print.",
        },
        {
          question: "Where do I access purchased courses and downloads?",
          answer:
            "Everything you buy appears straight away under My learning after you sign in.",
        },
      ],
    },
  },
};

// ── Page Builder block catalogue (drives the no-code editor forms) ───────────

export type BlockFieldKind = "text" | "textarea" | "link" | "image" | "select" | "list";

export interface BlockField {
  key: string;
  label: string;
  kind: BlockFieldKind;
  help?: string;
  options?: { value: string; label: string }[];
  /** For kind "list": the fields of each row. */
  itemFields?: { key: string; label: string; kind: "text" | "textarea" }[];
  maxItems?: number;
}

export interface BlockDefinition {
  type: SectionType;
  label: string;
  icon: string;
  description: string;
  /** Built-in blocks show live catalog data and can only appear once. */
  unique?: boolean;
  fields: BlockField[];
  defaults: Record<string, unknown>;
}

const sectionDefault = (type: SectionType) =>
  DEFAULT_SECTIONS.find((s) => s.type === type)?.data ?? {};

export const BLOCK_LIBRARY: BlockDefinition[] = [
  {
    type: "hero",
    label: "Hero banner",
    icon: "web_asset",
    description: "Big headline at the top with buttons, a picture and quick stats.",
    unique: true,
    defaults: sectionDefault("hero"),
    fields: [
      { key: "badge", label: "Small badge above the headline", kind: "text" },
      { key: "title", label: "Headline", kind: "textarea" },
      { key: "subtitle", label: "Supporting text", kind: "textarea" },
      { key: "primaryLabel", label: "Main button text", kind: "text" },
      { key: "primaryHref", label: "Main button goes to", kind: "link" },
      { key: "secondaryLabel", label: "Second button text (leave empty to hide)", kind: "text" },
      { key: "secondaryHref", label: "Second button goes to", kind: "link" },
      {
        key: "visual",
        label: "Right-hand side",
        kind: "select",
        options: [
          { value: "3d", label: "Animated 3D year ring" },
          { value: "image", label: "Picture" },
        ],
        help: "The 3D ring shows the picture below until it loads, and on phones that cannot run it.",
      },
      { key: "imageUrl", label: "Picture", kind: "image" },
      { key: "imageAlt", label: "Picture description (for screen readers)", kind: "text" },
      { key: "cardTitle", label: "Caption title under the picture", kind: "text" },
      { key: "cardSubtitle", label: "Caption text under the picture", kind: "text" },
      { key: "cardTag", label: "Caption tag", kind: "text" },
      {
        key: "stats",
        label: "Quick stats",
        kind: "list",
        maxItems: 4,
        itemFields: [
          { key: "value", label: "Number", kind: "text" },
          { key: "label", label: "Label", kind: "text" },
        ],
      },
    ],
  },
  {
    type: "courses",
    label: "Recorded courses",
    icon: "menu_book",
    description: "Shows your published courses automatically.",
    unique: true,
    defaults: sectionDefault("courses"),
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "subheading", label: "Supporting text", kind: "textarea" },
    ],
  },
  {
    type: "products",
    label: "Digital products",
    icon: "inventory_2",
    description: "Shows templates, prompt libraries and bundles with filter tabs.",
    unique: true,
    defaults: sectionDefault("products"),
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "subheading", label: "Supporting text", kind: "textarea" },
    ],
  },
  {
    type: "webinars",
    label: "Live webinars",
    icon: "video_camera_front",
    description: "Shows upcoming webinars with seat booking.",
    unique: true,
    defaults: sectionDefault("webinars"),
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "subheading", label: "Supporting text", kind: "textarea" },
    ],
  },
  {
    type: "text",
    label: "Text block",
    icon: "notes",
    description: "A heading with paragraphs of text.",
    defaults: { heading: "About Skill 365", body: "Write your story here.\n\nLeave a blank line to start a new paragraph.", align: "left" },
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "body", label: "Text (blank line = new paragraph)", kind: "textarea" },
      {
        key: "align",
        label: "Alignment",
        kind: "select",
        options: [
          { value: "left", label: "Left" },
          { value: "center", label: "Centered" },
        ],
      },
    ],
  },
  {
    type: "image",
    label: "Picture banner",
    icon: "image",
    description: "A wide picture with an optional caption and link.",
    defaults: { imageUrl: "/images/hero-learning.jpg", alt: "", caption: "", linkHref: "" },
    fields: [
      {
        key: "visual",
        label: "Right-hand side",
        kind: "select",
        options: [
          { value: "3d", label: "Animated 3D year ring" },
          { value: "image", label: "Picture" },
        ],
        help: "The 3D ring shows the picture below until it loads, and on phones that cannot run it.",
      },
      { key: "imageUrl", label: "Picture", kind: "image" },
      { key: "alt", label: "Picture description (for screen readers)", kind: "text" },
      { key: "caption", label: "Caption (optional)", kind: "text" },
      { key: "linkHref", label: "Clicking the picture goes to (optional)", kind: "link" },
    ],
  },
  {
    type: "cta",
    label: "Call to action",
    icon: "campaign",
    description: "A colored band with a message and a button.",
    defaults: {
      heading: "Ready to start learning?",
      body: "Join thousands of professionals building new skills every day.",
      buttonLabel: "Get started",
      buttonHref: "/signin",
      style: "primary",
    },
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "body", label: "Text", kind: "textarea" },
      { key: "buttonLabel", label: "Button text", kind: "text" },
      { key: "buttonHref", label: "Button goes to", kind: "link" },
      {
        key: "style",
        label: "Color",
        kind: "select",
        options: [
          { value: "primary", label: "Brand color" },
          { value: "accent", label: "Accent color" },
          { value: "neutral", label: "Light / neutral" },
        ],
      },
    ],
  },
  {
    type: "stats",
    label: "Numbers & highlights",
    icon: "monitoring",
    description: "A row of big numbers with labels.",
    defaults: {
      heading: "Skill 365 in numbers",
      items: [
        { value: "18,400+", label: "Learners" },
        { value: "120+", label: "Lessons" },
        { value: "4.9", label: "Average rating" },
      ],
    },
    fields: [
      { key: "heading", label: "Heading (optional)", kind: "text" },
      {
        key: "items",
        label: "Highlights",
        kind: "list",
        maxItems: 6,
        itemFields: [
          { key: "value", label: "Number", kind: "text" },
          { key: "label", label: "Label", kind: "text" },
        ],
      },
    ],
  },
  {
    type: "faq",
    label: "Questions & answers",
    icon: "help",
    description: "Frequently asked questions that open when clicked.",
    defaults: {
      heading: "Frequently asked questions",
      items: [{ question: "Do I get lifetime access?", answer: "Yes — every recorded course includes lifetime access and updates." }],
    },
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      {
        key: "items",
        label: "Questions",
        kind: "list",
        maxItems: 20,
        itemFields: [
          { key: "question", label: "Question", kind: "text" },
          { key: "answer", label: "Answer", kind: "textarea" },
        ],
      },
    ],
  },
];

export function getBlockDefinition(type: string): BlockDefinition | undefined {
  return BLOCK_LIBRARY.find((b) => b.type === type);
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Deep-merge stored values over defaults so new settings fields always have a value. */
export function mergeDeep<T>(base: T, override: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    if (override === undefined || override === null) return base;
    if (Array.isArray(base)) return (Array.isArray(override) ? override : base) as T;
    return (typeof override === typeof base ? override : base) as T;
  }
  const out: Record<string, unknown> = { ...base };
  for (const key of Object.keys(base)) {
    out[key] = mergeDeep((base as Record<string, unknown>)[key], override[key]);
  }
  return out as T;
}

/** Turn any stored JSON into valid settings, falling back to defaults per field. */
export function normalizeSettings(raw: unknown): SiteSettings {
  const merged = mergeDeep(DEFAULT_SETTINGS, raw);
  const parsed = siteSettingsSchema.safeParse(merged);
  if (!parsed.success) return DEFAULT_SETTINGS;
  const settings = parsed.data;
  // Saved copies of the old default palette follow the new default palette.
  if (sameColors(settings.appearance.light, LEGACY_LIGHT)) settings.appearance.light = DEFAULT_LIGHT;
  if (sameColors(settings.appearance.dark, LEGACY_DARK)) settings.appearance.dark = DEFAULT_DARK;
  // Old developer wording in saved navigation.
  for (const link of settings.navigation.footer) {
    if (link.label === "Role Portals (Sign In)") link.label = "Sign in";
  }
  return settings;
}

export function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
}

// ── Theme → CSS variables ────────────────────────────────────────────────────

function hexToRgb(hexValue: string): [number, number, number] {
  const n = parseInt(hexValue.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]: [number, number, number]): string {
  return (
    "#" +
    [r, g, b]
      .map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0"))
      .join("")
  );
}

/** Mix two colors; amount 0 = a, 1 = b. */
export function mix(a: string, b: string, amount: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex([0, 1, 2].map((i) => ca[i] + (cb[i] - ca[i]) * amount) as [number, number, number]);
}

function luminance(hexValue: string): number {
  const [r, g, b] = hexToRgb(hexValue).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Pick black or white text for a background color. */
export function readableOn(bg: string): string {
  return contrastRatio(bg, "#FFFFFF") >= contrastRatio(bg, "#111111") ? "#FFFFFF" : "#111111";
}

function colorVars(c: ColorSet, isDark: boolean): Record<string, string> {
  const towards = isDark ? "#FFFFFF" : "#000000";
  return {
    "--color-primary": c.primary,
    "--color-on-primary": c.onPrimary,
    "--color-primary-container": c.primaryContainer,
    "--color-on-primary-container": mix(readableOn(c.primaryContainer), c.primaryContainer, 0.2),
    "--color-secondary": c.secondary,
    "--color-on-secondary": readableOn(c.secondary),
    "--color-secondary-container": mix(c.secondary, c.background, 0.6),
    "--color-on-secondary-container": mix(c.secondary, towards, 0.25),
    "--color-tertiary": c.tertiary,
    "--color-on-tertiary": readableOn(c.tertiary),
    "--color-tertiary-container": c.tertiaryContainer,
    "--color-on-tertiary-container": mix(readableOn(c.tertiaryContainer), c.tertiaryContainer, 0.2),
    "--color-background": c.background,
    "--color-on-background": c.text,
    "--color-surface": c.background,
    "--color-surface-dim": mix(c.background, towards, 0.12),
    "--color-surface-bright": isDark ? mix(c.background, "#FFFFFF", 0.15) : c.background,
    "--color-surface-container-lowest": c.card,
    "--color-surface-container-low": c.softSurface,
    "--color-surface-container": mix(c.softSurface, towards, 0.03),
    "--color-surface-container-high": mix(c.softSurface, towards, 0.06),
    "--color-surface-container-highest": mix(c.softSurface, towards, 0.09),
    "--color-on-surface": c.text,
    "--color-surface-variant": mix(c.border, c.background, 0.45),
    "--color-on-surface-variant": c.mutedText,
    "--color-outline": mix(c.border, c.mutedText, 0.5),
    "--color-outline-variant": c.border,
    "--color-inverse-surface": c.text,
    "--color-inverse-on-surface": c.background,
    "--color-inverse-primary": mix(c.primary, isDark ? "#000000" : "#FFFFFF", 0.55),
  };
}

const ERROR_LIGHT_VARS: Record<string, string> = {
  "--color-error": "#b91c1c",
  "--color-on-error": "#ffffff",
  "--color-error-container": "#fee2e2",
  "--color-on-error-container": "#7f1d1d",
};

const ERROR_DARK_VARS: Record<string, string> = {
  "--color-error": "#fca5a5",
  "--color-on-error": "#450a0a",
  "--color-error-container": "#7f1d1d",
  "--color-on-error-container": "#fee2e2",
};

/** Default color tokens (globals.css holds the same values; used when a palette is reset). */
const ORIGINAL_LIGHT_VARS: Record<string, string> = {
  ...colorVars(DEFAULT_LIGHT, false),
  ...ERROR_LIGHT_VARS,
};

const ORIGINAL_DARK_VARS: Record<string, string> = {
  ...colorVars(DEFAULT_DARK, true),
  ...ERROR_DARK_VARS,
};

const RADIUS_SCALES: Record<SiteSettings["appearance"]["cornerStyle"], number> = {
  sharp: 0,
  soft: 1,
  rounded: 1.5,
  pill: 2.25,
};

/** CSS that applies the Admin's colors, fonts and corner style on top of globals.css. */
export function buildThemeCss(
  appearance: SiteSettings["appearance"],
  options: { forceColors?: boolean } = {}
): string {
  const block = (selector: string, vars: Record<string, string>) =>
    `${selector}{${Object.entries(vars)
      .map(([k, v]) => `${k}:${v}`)
      .join(";")}}`;
  const r = RADIUS_SCALES[appearance.cornerStyle] ?? 1;
  const base: Record<string, string> = {
    "--font-wix": `"${appearance.headingFont}", sans-serif`,
    "--font-instrument": `"${appearance.bodyFont}", sans-serif`,
    "--radius-sm": `${4 * r}px`,
    "--radius": `${8 * r}px`,
    "--radius-md": `${12 * r}px`,
    "--radius-lg": `${16 * r}px`,
    "--radius-xl": `${24 * r}px`,
  };
  // An untouched palette keeps the exact hand-tuned colors from globals.css.
  const same = sameColors;
  // The live preview always sends colors, so a reset draft overrides published custom colors.
  const lightVars = same(appearance.light, DEFAULT_LIGHT)
    ? options.forceColors
      ? ORIGINAL_LIGHT_VARS
      : {}
    : colorVars(appearance.light, false);
  const darkVars = same(appearance.dark, DEFAULT_DARK)
    ? options.forceColors
      ? ORIGINAL_DARK_VARS
      : {}
    : colorVars(appearance.dark, true);
  return [
    block(":root", { ...base, ...lightVars }),
    Object.keys(darkVars).length ? block(".dark", darkVars) : "",
  ].join("\n");
}

export function googleFontsHref(appearance: SiteSettings["appearance"]): string {
  const families = new Set<string>([appearance.headingFont, appearance.bodyFont]);
  const parts = [...families].map((f) => `family=${f.replace(/ /g, "+")}:wght@400;500;600;700`);
  return `https://fonts.googleapis.com/css2?${parts.join("&")}&display=swap`;
}
