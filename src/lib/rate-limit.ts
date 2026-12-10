/**
 * A small in-memory limiter for repeated failed attempts (e.g. wrong passwords).
 * It lives in the server's memory, so it resets when the app restarts. That is
 * enough to slow down password guessing on a single server, at no cost.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;

type Entry = { count: number; firstAt: number };
const g = globalThis as unknown as { __skill365Failures?: Map<string, Entry> };
const failures = (g.__skill365Failures ??= new Map<string, Entry>());

function current(key: string): Entry | null {
  const entry = failures.get(key);
  if (!entry) return null;
  if (Date.now() - entry.firstAt > WINDOW_MS) {
    failures.delete(key);
    return null;
  }
  return entry;
}

/** Minutes left before this key may try again, or 0 if it is not blocked. */
export function blockedMinutes(key: string, maxFailures = MAX_FAILURES): number {
  const entry = current(key);
  if (!entry || entry.count < maxFailures) return 0;
  return Math.max(1, Math.ceil((entry.firstAt + WINDOW_MS - Date.now()) / 60000));
}

export function recordFailure(key: string): void {
  const entry = current(key);
  if (entry) entry.count += 1;
  else failures.set(key, { count: 1, firstAt: Date.now() });

  // Keep memory bounded.
  if (failures.size > 5000) {
    for (const [k, v] of failures) {
      if (Date.now() - v.firstAt > WINDOW_MS) failures.delete(k);
    }
  }
}

export function clearFailures(key: string): void {
  failures.delete(key);
}

/**
 * Counts one attempt for `key` and says whether it is over `max` attempts in
 * `windowMs`. Used for things that send email, so nobody can flood an inbox.
 */
type Hits = { count: number; firstAt: number };
const gh = globalThis as unknown as { __skill365Hits?: Map<string, Hits> };
const hits = (gh.__skill365Hits ??= new Map<string, Hits>());

export function overLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now - entry.firstAt > windowMs) {
    hits.set(key, { count: 1, firstAt: now });
  } else {
    entry.count += 1;
  }
  if (hits.size > 5000) {
    for (const [k, v] of hits) {
      if (now - v.firstAt > 60 * 60 * 1000) hits.delete(k);
    }
  }
  return (hits.get(key)?.count ?? 0) > max;
}

/**
 * Like overLimit, but only for a known visitor IP. If the host ever stops
 * passing the IP, every visitor would share one "unknown" bucket and real
 * people would be blocked, so per-IP limits are skipped in that case.
 */
export function ipOverLimit(ip: string, scope: string, max: number, windowMs: number): boolean {
  if (ip === "unknown") return false;
  return overLimit(`${scope}:${ip}`, max, windowMs);
}

/** The visitor's IP address as the host's proxy reports it. */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}
