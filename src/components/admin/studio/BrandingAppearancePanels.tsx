"use client";

import React from "react";
import {
  DEFAULT_DARK,
  DEFAULT_LIGHT,
  FONT_CHOICES,
  mix,
  readableOn,
  type ColorSet,
  type SiteSettings,
} from "@/lib/site-settings-schema";
import {
  Card,
  ColorField,
  ContrastBadge,
  FieldGrid,
  IconField,
  ImageField,
  SelectField,
  SmallButton,
  TextArea,
  TextField,
  Toggle,
} from "./fields";

export interface PanelProps {
  draft: SiteSettings;
  setDraft: (updater: (draft: SiteSettings) => SiteSettings) => void;
}

// ── Branding ─────────────────────────────────────────────────────────────────

export function BrandingPanel({ draft, setDraft }: PanelProps) {
  const b = draft.branding;
  const set = <K extends keyof SiteSettings["branding"]>(key: K, value: SiteSettings["branding"][K]) =>
    setDraft((d) => ({ ...d, branding: { ...d.branding, [key]: value } }));
  const setSocial = (key: keyof SiteSettings["branding"]["socials"], value: string) =>
    setDraft((d) => ({ ...d, branding: { ...d.branding, socials: { ...d.branding.socials, [key]: value } } }));

  return (
    <div className="flex flex-col gap-6">
      <Card title="Logo" icon="branding_watermark" description="Upload your logo. It appears in the header, footer and sign-in page.">
        <FieldGrid>
          <ImageField
            label="Logo picture"
            value={b.logoUrl}
            onChange={(v) => set("logoUrl", v)}
            help="Leave empty to use the icon tile below. PNG with a transparent background works best."
          />
          <IconField label="Icon tile (used when there is no logo picture)" value={b.logoIcon} onChange={(v) => set("logoIcon", v)} />
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface" htmlFor="logo-height">
              Logo height: <span className="tabular-nums">{b.logoHeight}px</span>
            </label>
            <input
              id="logo-height"
              type="range"
              min={20}
              max={80}
              value={b.logoHeight}
              onChange={(e) => set("logoHeight", Number(e.target.value))}
              className="accent-primary"
            />
          </div>
          <Toggle
            label="Show site name next to the logo"
            description="Turn off if your logo picture already contains the name."
            checked={b.showSiteNameNextToLogo}
            onChange={(v) => set("showSiteNameNextToLogo", v)}
          />
          <ImageField
            label="Browser tab icon (favicon)"
            value={b.faviconUrl}
            onChange={(v) => set("faviconUrl", v)}
            help="A small square picture. If empty, the logo is used."
          />
        </FieldGrid>
      </Card>

      <Card title="Name & text" icon="badge" description="Your brand name and the words shown in the browser tab, footer and app install.">
        <FieldGrid>
          <TextField label="Site name" value={b.siteName} onChange={(v) => set("siteName", v)} maxLength={60} />
          <TextField label="Tagline" value={b.tagline} onChange={(v) => set("tagline", v)} help="Shown in the browser tab after the name." />
          <TextArea label="Footer description" value={b.footerAbout} onChange={(v) => set("footerAbout", v)} rows={2} />
          <TextField label="Copyright line" value={b.copyright} onChange={(v) => set("copyright", v)} wide />
        </FieldGrid>
      </Card>

      <Card title="Contact details & social media" icon="share" description="Leave a field empty to hide that button everywhere on the site.">
        <FieldGrid>
          <TextField label="Contact email" value={b.contactEmail} onChange={(v) => set("contactEmail", v)} placeholder="hello@example.com" />
          <TextField label="WhatsApp number" value={b.whatsappNumber} onChange={(v) => set("whatsappNumber", v)} placeholder="+1 555 019 2834" />
          <TextField label="LinkedIn page" value={b.socials.linkedin} onChange={(v) => setSocial("linkedin", v)} placeholder="https://linkedin.com/company/…" />
          <TextField label="Instagram" value={b.socials.instagram} onChange={(v) => setSocial("instagram", v)} placeholder="https://instagram.com/…" />
          <TextField label="Facebook" value={b.socials.facebook} onChange={(v) => setSocial("facebook", v)} placeholder="https://facebook.com/…" />
          <TextField label="YouTube" value={b.socials.youtube} onChange={(v) => setSocial("youtube", v)} placeholder="https://youtube.com/@…" />
          <TextField label="X (Twitter)" value={b.socials.x} onChange={(v) => setSocial("x", v)} placeholder="https://x.com/…" />
        </FieldGrid>
      </Card>
    </div>
  );
}

// ── Appearance ───────────────────────────────────────────────────────────────

interface ColorPreset {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
}

const PRESETS: ColorPreset[] = [
  { name: "Skill 365 blue (default)", primary: "#1F45B5", secondary: "#52525B", accent: "#C2410C" },
  { name: "Emerald", primary: "#047857", secondary: "#3F6B5E", accent: "#B45309" },
  { name: "Violet", primary: "#6D28D9", secondary: "#5B4B8A", accent: "#DB2777" },
  { name: "Sunset", primary: "#C2410C", secondary: "#7C4A3A", accent: "#0F766E" },
  { name: "Ocean", primary: "#0E7490", secondary: "#3C6672", accent: "#E11D48" },
  { name: "Charcoal", primary: "#1F2937", secondary: "#4B5563", accent: "#D97706" },
];

/** Build full light and dark palettes from three brand colors. */
function paletteFromBrand(p: ColorPreset): { light: ColorSet; dark: ColorSet } {
  if (p.primary === DEFAULT_LIGHT.primary) return { light: DEFAULT_LIGHT, dark: DEFAULT_DARK };
  const light: ColorSet = {
    ...DEFAULT_LIGHT,
    primary: p.primary,
    onPrimary: readableOn(p.primary),
    primaryContainer: mix(p.primary, "#FFFFFF", 0.18),
    secondary: p.secondary,
    tertiary: mix(p.accent, "#000000", 0.25),
    tertiaryContainer: p.accent,
    background: mix(p.primary, "#FFFFFF", 0.97),
    softSurface: mix(p.primary, "#FFFFFF", 0.94),
    border: mix(p.primary, "#C8C8D0", 0.85),
  };
  const darkPrimary = mix(p.primary, "#FFFFFF", 0.65);
  const dark: ColorSet = {
    ...DEFAULT_DARK,
    primary: darkPrimary,
    onPrimary: mix(p.primary, "#000000", 0.45),
    primaryContainer: p.primary,
    secondary: mix(p.secondary, "#FFFFFF", 0.6),
    tertiary: mix(p.accent, "#FFFFFF", 0.55),
    tertiaryContainer: p.accent,
  };
  return { light, dark };
}

const COLOR_FIELDS: { key: keyof ColorSet; label: string; help?: string }[] = [
  { key: "primary", label: "Main brand color", help: "Buttons, links, highlights" },
  { key: "onPrimary", label: "Text on main color" },
  { key: "primaryContainer", label: "Button hover color" },
  { key: "secondary", label: "Secondary color" },
  { key: "tertiary", label: "Accent color", help: "Badges and special labels" },
  { key: "tertiaryContainer", label: "Accent background" },
  { key: "background", label: "Page background" },
  { key: "card", label: "Cards & header background" },
  { key: "softSurface", label: "Soft section background" },
  { key: "text", label: "Main text" },
  { key: "mutedText", label: "Secondary text" },
  { key: "border", label: "Borders & dividers" },
];

function PaletteEditor({
  mode,
  colors,
  onChange,
  onReset,
}: {
  mode: "light" | "dark";
  colors: ColorSet;
  onChange: (key: keyof ColorSet, value: string) => void;
  onReset: () => void;
}) {
  return (
    <Card
      title={mode === "light" ? "Light mode colors" : "Dark mode colors"}
      icon={mode === "light" ? "light_mode" : "dark_mode"}
      actions={
        <SmallButton icon="restart_alt" onClick={onReset}>
          Reset to original
        </SmallButton>
      }
    >
      <div
        className="rounded-lg border p-4 flex flex-col gap-3"
        style={{ background: colors.background, borderColor: colors.border }}
      >
        <div className="rounded-md p-4 flex flex-col gap-2" style={{ background: colors.card, border: `1px solid ${colors.border}` }}>
          <span className="font-headline text-headline-sm" style={{ color: colors.text }}>
            Sample card heading
          </span>
          <span className="font-body text-body-md" style={{ color: colors.mutedText }}>
            This is how secondary text looks on a card.
          </span>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="px-3 py-1.5 rounded font-label text-label-md" style={{ background: colors.primary, color: colors.onPrimary }}>
              Main button
            </span>
            <span className="px-3 py-1.5 rounded font-label text-label-md" style={{ background: colors.tertiaryContainer, color: readableOn(colors.tertiaryContainer) }}>
              Accent badge
            </span>
            <span className="font-label text-label-md underline" style={{ color: colors.primary }}>
              A link
            </span>
          </div>
        </div>
        <div className="rounded-md p-3 font-body text-body-sm" style={{ background: colors.softSurface, color: colors.mutedText }}>
          Soft section background
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <ContrastBadge fg={colors.text} bg={colors.background} label="Text" />
        <ContrastBadge fg={colors.onPrimary} bg={colors.primary} label="Buttons" />
        <ContrastBadge fg={colors.mutedText} bg={colors.card} label="Secondary text" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {COLOR_FIELDS.map((f) => (
          <ColorField key={f.key} label={f.label} help={f.help} value={colors[f.key]} onChange={(v) => onChange(f.key, v)} />
        ))}
      </div>
    </Card>
  );
}

export function AppearancePanel({ draft, setDraft }: PanelProps) {
  const a = draft.appearance;
  const set = <K extends keyof SiteSettings["appearance"]>(key: K, value: SiteSettings["appearance"][K]) =>
    setDraft((d) => ({ ...d, appearance: { ...d.appearance, [key]: value } }));
  const setColor = (mode: "light" | "dark", key: keyof ColorSet, value: string) =>
    setDraft((d) => ({
      ...d,
      appearance: { ...d.appearance, [mode]: { ...d.appearance[mode], [key]: value } },
    }));

  const fontsHref = `https://fonts.googleapis.com/css2?${FONT_CHOICES.map(
    (f) => `family=${f.replace(/ /g, "+")}:wght@500;700`
  ).join("&")}&display=swap`;

  return (
    <div className="flex flex-col gap-6">
      <link rel="stylesheet" href={fontsHref} />

      <Card title="Color themes" icon="palette" description="Start from a ready-made theme, then fine-tune any color below.">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {PRESETS.map((p) => {
            const active = a.light.primary.toUpperCase() === p.primary.toUpperCase();
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  const { light, dark } = paletteFromBrand(p);
                  setDraft((d) => ({ ...d, appearance: { ...d.appearance, light, dark } }));
                }}
                className={`flex flex-col gap-2 p-3 rounded-md border text-left cursor-pointer transition-colors ${
                  active ? "border-primary ring-2 ring-primary" : "border-outline-variant hover:border-primary"
                }`}
              >
                <span className="flex gap-1.5">
                  {[p.primary, p.secondary, p.accent].map((c) => (
                    <span key={c} className="w-7 h-7 rounded-full border border-black/10" style={{ background: c }} />
                  ))}
                </span>
                <span className="font-label text-label-md text-on-surface">{p.name}</span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="Fonts & shape" icon="text_fields">
        <FieldGrid>
          <div className="flex flex-col gap-2">
            <SelectField
              label="Headings font"
              value={a.headingFont}
              options={FONT_CHOICES.map((f) => ({ value: f, label: f }))}
              onChange={(v) => set("headingFont", v)}
            />
            <span className="text-[22px] font-bold text-on-surface" style={{ fontFamily: `"${a.headingFont}"` }}>
              Master new skills
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <SelectField
              label="Body text font"
              value={a.bodyFont}
              options={FONT_CHOICES.map((f) => ({ value: f, label: f }))}
              onChange={(v) => set("bodyFont", v)}
            />
            <span className="text-[15px] text-on-surface-variant" style={{ fontFamily: `"${a.bodyFont}"` }}>
              Self-paced courses and live webinars for professionals.
            </span>
          </div>
          <div className="flex flex-col gap-2 md:col-span-2">
            <span className="font-label text-label-md text-on-surface">Corner style</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  { value: "sharp", label: "Sharp", radius: 0 },
                  { value: "soft", label: "Soft (original)", radius: 8 },
                  { value: "rounded", label: "Rounded", radius: 12 },
                  { value: "pill", label: "Extra round", radius: 18 },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={a.cornerStyle === opt.value}
                  onClick={() => set("cornerStyle", opt.value)}
                  className={`flex flex-col items-center gap-2 p-3 border cursor-pointer ${
                    a.cornerStyle === opt.value ? "border-primary ring-2 ring-primary" : "border-outline-variant hover:border-primary"
                  }`}
                  style={{ borderRadius: 8 }}
                >
                  <span className="w-16 h-9 bg-primary" style={{ borderRadius: opt.radius }} />
                  <span className="font-label text-label-md text-on-surface">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
          <SelectField
            label="Theme visitors see first"
            value={a.defaultTheme}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
              { value: "system", label: "Match the visitor's device" },
            ]}
            onChange={(v) => set("defaultTheme", v)}
            help="Visitors can still switch if the theme button is on (Customer Options)."
          />
          <SelectField
            label="Footer style"
            value={a.footerStyle}
            options={[
              { value: "brand", label: "Brand color (original)" },
              { value: "dark", label: "Dark" },
              { value: "light", label: "Light" },
            ]}
            onChange={(v) => set("footerStyle", v)}
          />
        </FieldGrid>
      </Card>

      <PaletteEditor
        mode="light"
        colors={a.light}
        onChange={(k, v) => setColor("light", k, v)}
        onReset={() => set("light", DEFAULT_LIGHT)}
      />
      <PaletteEditor
        mode="dark"
        colors={a.dark}
        onChange={(k, v) => setColor("dark", k, v)}
        onReset={() => set("dark", DEFAULT_DARK)}
      />
    </div>
  );
}
