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

export function generateCertificateCode(slug: string): string {
  const prefix = slug
    .split("-")
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 3)
    .padEnd(2, "S");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `S365-2026-${prefix}${rand}`;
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
  // Short clips uploaded from the course launch editor
  if (/^\/api\/files\/[A-Za-z0-9_-]+$/.test(trimmed)) {
    return { kind: "video", src: trimmed };
  }
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) {
    return { kind: "video", src: trimmed };
  }
  return { kind: "interactive" };
}
