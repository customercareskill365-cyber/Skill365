import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSiteSettings } from "@/lib/site-settings";

const schema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

/**
 * Password reset emails are not set up yet, so say so honestly instead of
 * claiming a link was sent. The same answer is given whether or not the
 * email has an account, so this can't be used to check who has signed up.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email address" },
        { status: 400 }
      );
    }

    const settings = await getSiteSettings();
    const contact = settings.branding.contactEmail?.trim();

    return NextResponse.json({
      ok: true,
      message:
        "Password reset by email isn't available yet. If you signed up with Google, use \"Continue with Google\". " +
        (contact
          ? `Otherwise, email ${contact} from your account email and we'll reset it for you.`
          : "Otherwise, use the Contact page and we'll reset it for you."),
    });
  } catch {
    return NextResponse.json({ error: "Unable to process password reset request" }, { status: 500 });
  }
}
