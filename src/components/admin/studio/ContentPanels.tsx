"use client";

import React, { useState } from "react";
import {
  BLOCK_LIBRARY,
  getBlockDefinition,
  newId,
  type BlockField,
  type NavLink,
  type PageSection,
  type SiteSettings,
} from "@/lib/site-settings-schema";
import {
  Card,
  FieldGrid,
  IconField,
  ImageField,
  LinkSuggestions,
  SelectField,
  SmallButton,
  SortableList,
  TextArea,
  TextField,
  Toggle,
  moveItem,
} from "./fields";
import type { PanelProps } from "./BrandingAppearancePanels";

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function rows(v: unknown): Record<string, string>[] {
  return Array.isArray(v) ? (v as Record<string, string>[]) : [];
}

// ── Page Builder ─────────────────────────────────────────────────────────────

function BlockFieldEditor({
  field,
  value,
  onChange,
  linkListId,
}: {
  field: BlockField;
  value: unknown;
  onChange: (value: unknown) => void;
  linkListId: string;
}) {
  switch (field.kind) {
    case "text":
      return <TextField label={field.label} help={field.help} value={str(value)} onChange={onChange} maxLength={300} />;
    case "textarea":
      return <TextArea label={field.label} help={field.help} value={str(value)} onChange={onChange} rows={3} />;
    case "link":
      return (
        <TextField
          label={field.label}
          help={field.help ?? "Pick a page from the list, or paste a web address"}
          value={str(value)}
          onChange={onChange}
          list={linkListId}
          maxLength={500}
        />
      );
    case "image":
      return <ImageField label={field.label} help={field.help} value={str(value)} onChange={onChange} wide />;
    case "select":
      return (
        <SelectField
          label={field.label}
          help={field.help}
          value={str(value) || field.options?.[0]?.value || ""}
          options={field.options ?? []}
          onChange={onChange}
        />
      );
    case "list": {
      const list = rows(value);
      const itemFields = field.itemFields ?? [];
      const max = field.maxItems ?? 10;
      const update = (next: Record<string, string>[]) => onChange(next);
      return (
        <div className="md:col-span-2 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface">{field.label}</span>
            <SmallButton
              icon="add"
              disabled={list.length >= max}
              onClick={() =>
                update([...list, Object.fromEntries(itemFields.map((f) => [f.key, ""]))])
              }
            >
              Add
            </SmallButton>
          </div>
          {list.length === 0 && (
            <p className="font-body text-body-sm text-on-surface-variant">Nothing here yet — click Add.</p>
          )}
          {list.map((row, index) => (
            <div key={index} className="flex gap-2 p-3 rounded-md border border-outline-variant bg-surface-container-low">
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                {itemFields.map((f) =>
                  f.kind === "textarea" ? (
                    <TextArea
                      key={f.key}
                      label={f.label}
                      value={str(row[f.key])}
                      rows={2}
                      onChange={(v) => update(list.map((r, i) => (i === index ? { ...r, [f.key]: v } : r)))}
                    />
                  ) : (
                    <TextField
                      key={f.key}
                      label={f.label}
                      value={str(row[f.key])}
                      onChange={(v) => update(list.map((r, i) => (i === index ? { ...r, [f.key]: v } : r)))}
                    />
                  )
                )}
              </div>
              <div className="flex flex-col gap-1">
                <SmallButton icon="arrow_upward" title="Move up" disabled={index === 0} onClick={() => update(moveItem(list, index, index - 1))} />
                <SmallButton icon="arrow_downward" title="Move down" disabled={index === list.length - 1} onClick={() => update(moveItem(list, index, index + 1))} />
                <SmallButton icon="delete" tone="danger" title="Remove" onClick={() => update(list.filter((_, i) => i !== index))} />
              </div>
            </div>
          ))}
        </div>
      );
    }
    default:
      return null;
  }
}

function sectionSummary(section: PageSection): string {
  const d = section.data;
  return str(d.title) || str(d.heading) || str(d.caption) || str(d.alt) || "";
}

export function PageBuilderPanel({ draft, setDraft }: PanelProps) {
  const sections = draft.homepage.sections;
  const [openId, setOpenId] = useState<string | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const setSections = (next: PageSection[]) =>
    setDraft((d) => ({ ...d, homepage: { ...d.homepage, sections: next } }));
  const updateSection = (id: string, patch: Partial<PageSection>) =>
    setSections(sections.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const anchorSuggestions = sections.map((s) => ({
    href: `/#${s.id}`,
    label: `Home › ${getBlockDefinition(s.type)?.label ?? s.type}`,
  }));
  const linkListId = "page-builder-links";

  function addBlock(type: PageSection["type"]) {
    const def = getBlockDefinition(type);
    if (!def) return;
    const section: PageSection = {
      id: def.unique ? type : newId(type),
      type,
      visible: true,
      data: JSON.parse(JSON.stringify(def.defaults)),
    };
    const openIndex = sections.findIndex((s) => s.id === openId);
    const insertAt = openIndex >= 0 ? openIndex + 1 : sections.length;
    const next = [...sections];
    next.splice(insertAt, 0, section);
    setSections(next);
    setOpenId(section.id);
    setShowLibrary(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <LinkSuggestions id={linkListId} extra={anchorSuggestions} />
      <Card
        title="Home page blocks"
        icon="view_agenda"
        description="Drag blocks by the ⋮⋮ handle (or use the arrows) to change their order. Click a block to edit its words and pictures."
        actions={
          <SmallButton icon="add" tone="primary" onClick={() => setShowLibrary((v) => !v)}>
            Add a block
          </SmallButton>
        }
      >
        {showLibrary && (
          <div className="p-4 rounded-lg border border-primary bg-surface-container-low flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-title text-title-md text-on-surface">Choose a block to add</h3>
              <SmallButton icon="close" title="Close" onClick={() => setShowLibrary(false)} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {BLOCK_LIBRARY.map((def) => {
                const used = def.unique && sections.some((s) => s.type === def.type);
                return (
                  <button
                    key={def.type}
                    type="button"
                    disabled={used}
                    onClick={() => addBlock(def.type)}
                    className="flex items-start gap-3 p-3 rounded-md border border-outline-variant bg-surface-container-lowest text-left hover:border-primary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">
                      {def.icon}
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="font-label text-label-lg text-on-surface">{def.label}</span>
                      <span className="font-body text-body-sm text-on-surface-variant">
                        {used ? "Already on the page" : def.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {sections.length === 0 ? (
          <p className="p-6 text-center rounded-md border border-dashed border-outline-variant font-body text-body-md text-on-surface-variant">
            The home page is empty. Click “Add a block” to start.
          </p>
        ) : (
          <SortableList
            items={sections}
            onReorder={setSections}
            itemLabel={(s) => getBlockDefinition(s.type)?.label ?? s.type}
            renderItem={(section) => {
              const def = getBlockDefinition(section.type);
              const open = openId === section.id;
              return (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2 justify-between">
                    <button
                      type="button"
                      onClick={() => setOpenId(open ? null : section.id)}
                      aria-expanded={open}
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer flex-1"
                    >
                      <span
                        className={`inline-flex items-center justify-center w-9 h-9 rounded shrink-0 ${
                          section.visible ? "bg-surface-container-low text-primary" : "bg-surface-container text-on-surface-variant"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          {def?.icon ?? "widgets"}
                        </span>
                      </span>
                      <span className="flex flex-col min-w-0">
                        <span className={`font-label text-label-lg ${section.visible ? "text-on-surface" : "text-on-surface-variant line-through"}`}>
                          {def?.label ?? section.type}
                          {!section.visible && <span className="no-underline"> · hidden</span>}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant truncate">
                          {sectionSummary(section) || def?.description}
                        </span>
                      </span>
                    </button>
                    <div className="flex items-center gap-1.5">
                      <SmallButton
                        icon={section.visible ? "visibility" : "visibility_off"}
                        title={section.visible ? "Hide this block" : "Show this block"}
                        onClick={() => updateSection(section.id, { visible: !section.visible })}
                      />
                      {!def?.unique && (
                        <SmallButton
                          icon="content_copy"
                          title="Duplicate"
                          onClick={() => {
                            const copy = { ...JSON.parse(JSON.stringify(section)), id: newId(section.type) };
                            const idx = sections.findIndex((s) => s.id === section.id);
                            const next = [...sections];
                            next.splice(idx + 1, 0, copy);
                            setSections(next);
                          }}
                        />
                      )}
                      {confirmDelete === section.id ? (
                        <>
                          <SmallButton
                            tone="danger"
                            icon="delete"
                            onClick={() => {
                              setSections(sections.filter((s) => s.id !== section.id));
                              setConfirmDelete(null);
                            }}
                          >
                            Remove
                          </SmallButton>
                          <SmallButton onClick={() => setConfirmDelete(null)}>Keep</SmallButton>
                        </>
                      ) : (
                        <SmallButton icon="delete" tone="danger" title="Remove block" onClick={() => setConfirmDelete(section.id)} />
                      )}
                      <SmallButton icon={open ? "expand_less" : "edit"} title={open ? "Close editor" : "Edit"} onClick={() => setOpenId(open ? null : section.id)} />
                    </div>
                  </div>
                  {open && def && (
                    <div className="pt-3 border-t border-outline-variant flex flex-col gap-3">
                      {def.unique && section.type !== "hero" && (
                        <p className="font-body text-body-sm text-on-surface-variant p-3 rounded bg-surface-container-low">
                          The items in this block come from your catalog. Add, edit or remove them in the
                          <strong className="text-on-surface"> Catalog &amp; Pricing</strong> tab.
                        </p>
                      )}
                      <FieldGrid>
                        {def.fields.map((field) => (
                          <BlockFieldEditor
                            key={field.key}
                            field={field}
                            value={section.data[field.key]}
                            linkListId={linkListId}
                            onChange={(value) =>
                              updateSection(section.id, { data: { ...section.data, [field.key]: value } })
                            }
                          />
                        ))}
                      </FieldGrid>
                      <p className="font-mono text-[11px] text-on-surface-variant">
                        Link to this block: /#{section.id}
                      </p>
                    </div>
                  )}
                </div>
              );
            }}
          />
        )}
      </Card>
    </div>
  );
}

// ── Navigation ───────────────────────────────────────────────────────────────

function NavListEditor({
  title,
  description,
  icon,
  links,
  max,
  onChange,
  linkListId,
}: {
  title: string;
  description: string;
  icon: string;
  links: NavLink[];
  max: number;
  onChange: (links: NavLink[]) => void;
  linkListId: string;
}) {
  const update = (id: string, patch: Partial<NavLink>) =>
    onChange(links.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  return (
    <Card
      title={title}
      icon={icon}
      description={description}
      actions={
        <SmallButton
          icon="add"
          tone="primary"
          disabled={links.length >= max}
          onClick={() =>
            onChange([
              ...links,
              { id: newId("link"), label: "New link", href: "/", icon: "link", visible: true, newTab: false },
            ])
          }
        >
          Add link
        </SmallButton>
      }
    >
      {links.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-variant">No links. Click “Add link”.</p>
      ) : (
        <SortableList
          items={links}
          onReorder={onChange}
          itemLabel={(l) => l.label}
          renderItem={(link) => (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
                <TextField label="Text" value={link.label} onChange={(v) => update(link.id, { label: v })} maxLength={60} />
                <TextField
                  label="Goes to"
                  value={link.href}
                  list={linkListId}
                  onChange={(v) => update(link.id, { href: v })}
                  maxLength={500}
                />
                <div className="flex items-center gap-1.5 pb-0.5">
                  <SmallButton
                    icon={link.visible ? "visibility" : "visibility_off"}
                    title={link.visible ? "Hide link" : "Show link"}
                    onClick={() => update(link.id, { visible: !link.visible })}
                  />
                  <SmallButton
                    icon="delete"
                    tone="danger"
                    title="Remove link"
                    onClick={() => onChange(links.filter((l) => l.id !== link.id))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                <IconField label="Icon (mobile menu)" value={link.icon} onChange={(v) => update(link.id, { icon: v })} />
                <label className="inline-flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={link.newTab}
                    onChange={(e) => update(link.id, { newTab: e.target.checked })}
                    className="rounded border-outline-variant text-primary"
                  />
                  Open in a new tab
                </label>
              </div>
            </div>
          )}
        />
      )}
    </Card>
  );
}

export function NavigationPanel({ draft, setDraft }: PanelProps) {
  const nav = draft.navigation;
  const linkListId = "navigation-links";
  const anchors = draft.homepage.sections.map((s) => ({
    href: `/#${s.id}`,
    label: `Home › ${getBlockDefinition(s.type)?.label ?? s.type}`,
  }));
  const set = <K extends keyof SiteSettings["navigation"]>(key: K, value: SiteSettings["navigation"][K]) =>
    setDraft((d) => ({ ...d, navigation: { ...d.navigation, [key]: value } }));

  return (
    <div className="flex flex-col gap-6">
      <LinkSuggestions id={linkListId} extra={anchors} />
      <NavListEditor
        title="Top menu"
        icon="menu"
        description="Links in the header (and the mobile menu). The Portal/Dashboard link is added automatically for signed-in people."
        links={nav.header}
        max={12}
        onChange={(links) => set("header", links)}
        linkListId={linkListId}
      />
      <Card title="Footer column title" icon="title">
        <FieldGrid>
          <TextField label="Heading above the footer links" value={nav.footerHeading} onChange={(v) => set("footerHeading", v)} />
        </FieldGrid>
      </Card>
      <NavListEditor
        title="Footer links"
        icon="bottom_navigation"
        description="Links listed in the footer."
        links={nav.footer}
        max={20}
        onChange={(links) => set("footer", links)}
        linkListId={linkListId}
      />
    </div>
  );
}

// ── Customer Options ─────────────────────────────────────────────────────────

export function CustomerOptionsPanel({ draft, setDraft }: PanelProps) {
  const c = draft.customer;
  const set = <K extends keyof SiteSettings["customer"]>(key: K, value: SiteSettings["customer"][K]) =>
    setDraft((d) => ({ ...d, customer: { ...d.customer, [key]: value } }));
  const setBar = <K extends keyof SiteSettings["customer"]["announcement"]>(
    key: K,
    value: SiteSettings["customer"]["announcement"][K]
  ) => set("announcement", { ...c.announcement, [key]: value });
  const setPage = <K extends keyof SiteSettings["customer"]["contactPage"]>(
    key: K,
    value: SiteSettings["customer"]["contactPage"][K]
  ) => set("contactPage", { ...c.contactPage, [key]: value });

  const topics = c.contactTopics.map((t, i) => ({ id: `topic-${i}`, value: t }));
  const [newTopic, setNewTopic] = useState("");

  return (
    <div className="flex flex-col gap-6">
      <LinkSuggestions id="customer-links" />
      <Card title="What customers can do" icon="tune" description="Turn features on or off for everyone visiting the site.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Toggle
            label="Allow new learner sign-ups"
            description="When off, the “Create account” option is hidden and new sign-ups are blocked."
            checked={c.allowSignup}
            onChange={(v) => set("allowSignup", v)}
          />
          <Toggle
            label="Light / dark mode button"
            description="When off, everyone sees the theme chosen in Appearance."
            checked={c.showThemeToggle}
            onChange={(v) => set("showThemeToggle", v)}
          />
          <Toggle
            label="Rabbit Mascot"
            description="The click-to-play rabbit on the page-not-found screen."
            checked={c.showMascot}
            onChange={(v) => set("showMascot", v)}
          />
          <Toggle
            label="“Install app” prompt"
            description="Offer to install the site as an app on phones and computers."
            checked={c.showInstallPrompt}
            onChange={(v) => set("showInstallPrompt", v)}
          />
          <Toggle
            label="Mobile bottom navigation bar"
            description="The Home / Catalog / Cart bar at the bottom of phone screens."
            checked={c.showMobileBottomNav}
            onChange={(v) => set("showMobileBottomNav", v)}
          />
        </div>
      </Card>

      <Card title="Announcement bar" icon="campaign" description="A thin message strip shown at the very top of every page.">
        <Toggle label="Show the announcement bar" checked={c.announcement.enabled} onChange={(v) => setBar("enabled", v)} />
        <FieldGrid>
          <TextField label="Message" value={c.announcement.text} onChange={(v) => setBar("text", v)} wide />
          <TextField label="Link text (optional)" value={c.announcement.linkLabel} onChange={(v) => setBar("linkLabel", v)} />
          <TextField label="Link goes to" value={c.announcement.linkHref} list="customer-links" onChange={(v) => setBar("linkHref", v)} />
          <SelectField
            label="Color"
            value={c.announcement.style}
            options={[
              { value: "primary", label: "Brand color" },
              { value: "accent", label: "Accent color" },
              { value: "neutral", label: "Light / neutral" },
            ]}
            onChange={(v) => setBar("style", v)}
          />
          <Toggle
            label="Visitors can close it"
            checked={c.announcement.dismissible}
            onChange={(v) => setBar("dismissible", v)}
          />
        </FieldGrid>
      </Card>

      <Card title="Contact form topics" icon="list" description="The choices in the “Topic” menu on the Contact page. Drag to reorder.">
        <SortableList
          items={topics}
          itemLabel={(t) => t.value}
          onReorder={(next) => set("contactTopics", next.map((t) => t.value))}
          renderItem={(t, index) => (
            <div className="flex items-center gap-2">
              <input
                aria-label={`Topic ${index + 1}`}
                value={t.value}
                maxLength={80}
                onChange={(e) =>
                  set(
                    "contactTopics",
                    c.contactTopics.map((x, i) => (i === index ? e.target.value : x))
                  )
                }
                className="flex-1 rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-3 py-2 font-body text-body-md"
              />
              <SmallButton
                icon="delete"
                tone="danger"
                title="Remove topic"
                disabled={c.contactTopics.length <= 1}
                onClick={() => set("contactTopics", c.contactTopics.filter((_, i) => i !== index))}
              />
            </div>
          )}
        />
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const v = newTopic.trim();
            if (!v || c.contactTopics.length >= 15) return;
            set("contactTopics", [...c.contactTopics, v]);
            setNewTopic("");
          }}
        >
          <input
            aria-label="New topic"
            placeholder="Add a new topic…"
            value={newTopic}
            maxLength={80}
            onChange={(e) => setNewTopic(e.target.value)}
            className="flex-1 rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-3 py-2 font-body text-body-md"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md hover:bg-primary-container cursor-pointer"
          >
            Add
          </button>
        </form>
      </Card>

      <Card title="Contact page" icon="contact_support" description="The words on the Contact page. Email, WhatsApp and social links come from Branding.">
        <FieldGrid>
          <TextField label="Small badge" value={c.contactPage.badge} onChange={(v) => setPage("badge", v)} />
          <TextField label="Typical reply time" value={c.contactPage.responseTime} onChange={(v) => setPage("responseTime", v)} />
          <TextField label="Page heading" value={c.contactPage.heading} onChange={(v) => setPage("heading", v)} wide />
          <TextArea label="Introduction" value={c.contactPage.intro} onChange={(v) => setPage("intro", v)} />
        </FieldGrid>
        <BlockFieldEditor
          field={{
            key: "faqs",
            label: "Quick answers",
            kind: "list",
            maxItems: 15,
            itemFields: [
              { key: "question", label: "Question", kind: "text" },
              { key: "answer", label: "Answer", kind: "textarea" },
            ],
          }}
          value={c.contactPage.faqs}
          linkListId="customer-links"
          onChange={(v) => setPage("faqs", v as SiteSettings["customer"]["contactPage"]["faqs"])}
        />
      </Card>
    </div>
  );
}
