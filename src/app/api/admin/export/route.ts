import { NextRequest, NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { requireRole } from "@/lib/auth";
import { buildAdminExport, exportFileName, parseExportRange } from "@/lib/admin-export";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/admin/export?from=YYYY-MM-DD&to=YYYY-MM-DD → Excel (.xlsx) report. Admins only. */
export async function GET(req: NextRequest) {
  const auth = await requireRole([UserRole.ADMIN]);
  if (auth.error) return auth.error;

  const params = req.nextUrl.searchParams;
  const parsed = parseExportRange(params.get("from"), params.get("to"));
  if (parsed.error !== null) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const file = await buildAdminExport(parsed.range);
    return new NextResponse(new Uint8Array(file), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${exportFileName(parsed.range)}"`,
        "Cache-Control": "no-store, private",
      },
    });
  } catch (error) {
    console.error("[admin export] failed:", error);
    return NextResponse.json({ error: "Couldn't create the Excel file. Please try again." }, { status: 500 });
  }
}
