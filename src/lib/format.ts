/** Prices are stored in the smallest unit (paise) and shown in Indian rupees. */
export function formatPrice(cents: number, withDecimals = false): string {
  if (cents === 0) return "Free";
  const rupees = cents / 100;
  const showDecimals = withDecimals || !Number.isInteger(rupees);
  return `₹${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  })}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * A certificate's public code, e.g. S365-CERT-7KQ2M9XHTA. Ten random characters
 * from a secure source, so codes can't be guessed to list other learners' names.
 */
export function generateCertificateCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(10);
  globalThis.crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return `S365-CERT-${out}`;
}

export function getVideoEmbed(url: string | null | undefined): {
  kind: "youtube" | "vimeo" | "video" | "interactive";
  src?: string;
} {
  if (!url || !url.trim()) {
    return { kind: "interactive" };
  }
  const trimmed = url.trim();
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch?.[1]) {
    return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}` };
  }
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return { kind: "vimeo", src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) {
    return { kind: "video", src: trimmed };
  }
  return { kind: "interactive" };
}
