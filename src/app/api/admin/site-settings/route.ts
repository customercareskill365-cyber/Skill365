import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSiteSettings, saveSiteSettings, SITE_SETTINGS_ID } from "@/lib/site-settings";
import {
  DEFAULT_SETTINGS,
  getBlockDefinition,
  siteSettingsSchema,
} from "@/lib/site-settings-schema";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const [settings, row] = await Promise.all([
    getSiteSettings(),
    prisma.siteSetting.findUnique({
      where: { id: SITE_SETTINGS_ID },
      select: { updatedAt: true },
    }),
  ]);
  return NextResponse.json({
    settings,
    defaults: DEFAULT_SETTINGS,
    updatedAt: row?.updatedAt ?? null,
  });
}

/** Publish a complete settings object (the editor always sends the whole draft). */
export async function PUT(req: NextRequest) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = siteSettingsSchema.safeParse((body as { settings?: unknown })?.settings);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: issue ? `${issue.path.join(" › ")}: ${issue.message}` : "Invalid settings",
      },
      { status: 400 }
    );
  }

  const settings = parsed.data;

  // Homepage blocks: known types only, unique blocks at most once, unique ids.
  const seenIds = new Set<string>();
  const seenUnique = new Set<string>();
  for (const section of settings.homepage.sections) {
    const def = getBlockDefinition(section.type);
    if (!def) {
      return NextResponse.json({ error: `Unknown block type "${section.type}"` }, { status: 400 });
    }
    if (seenIds.has(section.id)) {
      return NextResponse.json({ error: `Duplicate block id "${section.id}"` }, { status: 400 });
    }
    seenIds.add(section.id);
    if (def.unique) {
      if (seenUnique.has(section.type)) {
        return NextResponse.json(
          { error: `The "${def.label}" block can only be used once` },
          { status: 400 }
        );
      }
      seenUnique.add(section.type);
    }
    if (JSON.stringify(section.data).length > 50_000) {
      return NextResponse.json({ error: `The "${def.label}" block has too much content` }, { status: 400 });
    }
  }

  await saveSiteSettings(settings, auth.user.id);
  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true, settings, updatedAt: new Date().toISOString() });
}
