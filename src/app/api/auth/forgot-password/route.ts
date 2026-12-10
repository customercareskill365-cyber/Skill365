import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/site-settings";
import { getAppBaseUrl } from "@/lib/google-oauth";
import { clientIp, overLimit } from "@/lib/rate-limit";
import { escapeHtml, isMailConfigured, sendMail } from "@/lib/mailer";
import { RESET_LINK_MINUTES, hashResetToken, newResetToken } from "@/lib/password-reset";

const schema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

const FIFTEEN_MINUTES = 15 * 60 * 1000;

/**
 * "Forgot password": emails a one-time reset link that works for 60 minutes.
 * Works for Learner, Trainer and Admin accounts, and for Google accounts too
 * (they can use it to add a password). The answer is the same whether or not
 * the email has an account, so this can't be used to check who has signed up.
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
    const siteName = settings.branding.siteName || "Skill 365";

    if (!isMailConfigured()) {
      const contact = settings.branding.contactEmail?.trim();
      return NextResponse.json({
        ok: true,
        message:
          "Password reset by email isn't available yet. If you signed up with Google, use \"Continue with Google\". " +
          (contact
            ? `Otherwise, email ${contact} from your account email and we'll reset it for you.`
            : "Otherwise, use the Contact page and we'll reset it for you."),
      });
    }

    const linkBase = resetLinkBase(req);
    const email = parsed.data.email.trim().toLowerCase();
    const generic = NextResponse.json({
      ok: true,
      message: `If an account exists for ${email}, we've sent a link to reset the password. It works for ${RESET_LINK_MINUTES} minutes. Please check your inbox and spam folder.`,
    });

    // At most 3 emails per address and 10 requests per visitor every 15 minutes.
    const ip = clientIp(req.headers);
    if (overLimit(`forgot-ip:${ip}`, 10, FIFTEEN_MINUTES)) {
      return NextResponse.json(
        { error: "Too many requests. Please wait 15 minutes and try again." },
        { status: 429 }
      );
    }
    if (overLimit(`forgot-email:${email}`, 3, FIFTEEN_MINUTES)) return generic;

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, isActive: true },
    });
    if (!user || !user.isActive) return generic;

    const token = newResetToken();
    const expiresAt = new Date(Date.now() + RESET_LINK_MINUTES * 60 * 1000);
    // Only the newest link works: older unused links for this account stop working.
    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
      prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash: hashResetToken(token), expiresAt },
      }),
    ]);

    const link = `${linkBase}/reset-password?token=${encodeURIComponent(token)}`;
    const firstName = user.name.split(" ")[0] || "there";

    // Send in the background so the reply takes the same time whether or not the account exists.
    void sendMail({
      to: user.email,
      subject: `Reset your ${siteName} password`,
      text:
        `Hi ${firstName},\n\n` +
        `Someone (hopefully you) asked to reset the password for your ${siteName} account.\n\n` +
        `Open this link to choose a new password. It works for ${RESET_LINK_MINUTES} minutes and only once:\n${link}\n\n` +
        `If you usually sign in with Google, you can keep doing that. This link also lets you add a password.\n\n` +
        `If you didn't ask for this, you can ignore this email. Your password won't change.\n\n` +
        `${siteName}`,
      html: resetEmailHtml({ siteName, firstName, link }),
    }).catch((err) => {
      console.error("Password reset email failed:", err instanceof Error ? err.message : err);
    });

    return generic;
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Unable to process password reset request" }, { status: 500 });
  }
}

/**
 * The site address for the emailed link. On the live site this must come from
 * NEXT_PUBLIC_APP_URL, never from the request, so a faked "Host" header can't
 * make the email point to someone else's website.
 */
function resetLinkBase(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (configured && /^https?:\/\/[^/\s]+$/i.test(configured)) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXT_PUBLIC_APP_URL must be set to the site's address for reset emails.");
  }
  return getAppBaseUrl(req);
}

function resetEmailHtml({
  siteName,
  firstName,
  link,
}: {
  siteName: string;
  firstName: string;
  link: string;
}): string {
  const site = escapeHtml(siteName);
  const name = escapeHtml(firstName);
  const href = escapeHtml(link);
  return `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#1f2933;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;padding:32px;">
          <tr><td>
            <h1 style="margin:0 0 16px;font-size:22px;">Reset your password</h1>
            <p style="margin:0 0 12px;font-size:15px;line-height:1.5;">Hi ${name},</p>
            <p style="margin:0 0 20px;font-size:15px;line-height:1.5;">Someone (hopefully you) asked to reset the password for your ${site} account. Click the button to choose a new one.</p>
            <p style="margin:0 0 24px;">
              <a href="${href}" style="display:inline-block;background:#1F45B5;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-size:15px;font-weight:bold;">Choose a new password</a>
            </p>
            <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#52606d;">The link works for ${RESET_LINK_MINUTES} minutes and only once. If the button doesn't work, copy this link into your browser:<br><a href="${href}" style="color:#1F45B5;word-break:break-all;">${href}</a></p>
            <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#52606d;">If you usually sign in with Google, you can keep doing that. This link also lets you add a password.</p>
            <p style="margin:0;font-size:13px;line-height:1.5;color:#52606d;">If you didn't ask for this, you can ignore this email. Your password won't change.</p>
          </td></tr>
        </table>
        <p style="margin:16px 0 0;font-size:12px;color:#9aa5b1;">${site}</p>
      </td></tr>
    </table>
  </body>
</html>`;
}
