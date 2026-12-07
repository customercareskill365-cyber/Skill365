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
export function blockedMinutes(key: string): number {
  const entry = current(key);
  if (!entry || entry.count < MAX_FAILURES) return 0;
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
