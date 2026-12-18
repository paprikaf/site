import { createHash } from 'node:crypto';

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1_000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const MAX_TRACKED_CLIENTS = 1_000;

type RateLimitWindow = {
  count: number;
  resetAt: number;
};

export type RateLimitDecision =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number };

function parseForwardedAddress(header: string | null): string | null {
  if (!header) return null;
  const parts = header
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  return parts.at(-1) ?? null;
}

function getClientAddress(request: Request): string {
  // Prefer Vercel's edge-set headers over client-appendable x-forwarded-for.
  return (
    parseForwardedAddress(request.headers.get('x-vercel-forwarded-for')) ??
    request.headers.get('x-real-ip')?.trim() ??
    parseForwardedAddress(request.headers.get('x-forwarded-for')) ??
    'unknown'
  );
}

function getClientKey(request: Request): string {
  const salt = process.env.FIT_RATE_LIMIT_SALT ?? 'role-fit-v1';
  return createHash('sha256')
    .update(`${salt}:${getClientAddress(request)}`)
    .digest('hex');
}

/**
 * This is intentionally a best-effort abuse guard for v1. Vercel may run many
 * isolated instances, so this map cannot enforce a global or durable limit.
 * Provider budgets or a shared platform counter must remain the real backstop.
 */
export function createFitRateLimiter(): (
  request: Request,
  now?: number
) => RateLimitDecision {
  const windows = new Map<string, RateLimitWindow>();

  function pruneWindows(now: number): void {
    if (windows.size < MAX_TRACKED_CLIENTS) {
      return;
    }

    for (const [key, window] of windows) {
      if (window.resetAt <= now) {
        windows.delete(key);
      }
    }

    // Hard cap: evict oldest entries if active keys still exceed the ceiling.
    while (windows.size >= MAX_TRACKED_CLIENTS) {
      const oldest = windows.keys().next().value;
      if (oldest === undefined) break;
      windows.delete(oldest);
    }
  }

  return (request: Request, now = Date.now()): RateLimitDecision => {
    const key = getClientKey(request);
    const current = windows.get(key);

    if (!current || current.resetAt <= now) {
      if (current) {
        windows.delete(key);
      } else {
        pruneWindows(now);
      }
      windows.set(key, {
        count: 1,
        resetAt: now + RATE_LIMIT_WINDOW_MS,
      });
      return { allowed: true };
    }

    if (current.count >= RATE_LIMIT_MAX_REQUESTS) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((current.resetAt - now) / 1_000)
        ),
      };
    }

    current.count += 1;
    return { allowed: true };
  };
}

export const takeFitRateLimit = createFitRateLimiter();
