import "server-only";
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

/**
 * Sends email through any SMTP mailbox (free options: a Gmail account with an
 * App Password, or a Hostinger email mailbox once the site has its own domain).
 *
 * Set these on the server (Hostinger → Website → Node.js → Environment variables):
 *   SMTP_USER  the mailbox address, e.g. yourname@gmail.com
 *   SMTP_PASS  its App Password (Gmail) or mailbox password
 *   SMTP_HOST  optional, default smtp.gmail.com (Hostinger mail: smtp.hostinger.com)
 *   SMTP_PORT  optional, default 465
 *   MAIL_FROM_NAME optional, the sender name people see, default "Skill 365"
 */
interface MailConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  fromName: string;
}

function getMailConfig(): MailConfig | null {
  const user = process.env.SMTP_USER?.trim();
  // Gmail shows App Passwords in groups of four ("abcd efgh ijkl mnop"); spaces are not part of it.
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, "");
  if (!user || !pass) return null;
  const port = Number(process.env.SMTP_PORT) || 465;
  return {
    host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
    port,
    user,
    pass,
    fromName: (process.env.MAIL_FROM_NAME?.trim() || "Skill 365").replace(/["\r\n<>]/g, ""),
  };
}

export function isMailConfigured(): boolean {
  return getMailConfig() !== null;
}

const g = globalThis as unknown as { __skill365Mailer?: { key: string; transport: Transporter } };

function getTransport(config: MailConfig): Transporter {
  const key = `${config.host}:${config.port}:${config.user}`;
  if (g.__skill365Mailer?.key !== key) {
    g.__skill365Mailer = {
      key,
      transport: nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.port === 465,
        requireTLS: config.port !== 465,
        auth: { user: config.user, pass: config.pass },
        connectionTimeout: 15_000,
        greetingTimeout: 15_000,
        socketTimeout: 30_000,
        // Never read files or fetch URLs while building a message.
        disableFileAccess: true,
        disableUrlAccess: true,
      }),
    };
  }
  return g.__skill365Mailer.transport;
}

export async function sendMail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const config = getMailConfig();
  if (!config) throw new Error("Email is not set up: add SMTP_USER and SMTP_PASS on the server.");
  await getTransport(config).sendMail({
    from: { name: config.fromName, address: config.user },
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });
}

/** Escapes text for safe use inside an HTML email. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
