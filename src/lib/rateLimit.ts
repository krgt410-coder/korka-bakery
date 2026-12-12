/**
 * Простой in-memory rate limiter по IP.
 * Правило AGENTS.md: не более 5 заявок в 10 минут с одного IP.
 * Для одного узла Node этого достаточно; за reverse proxy IP берём из
 * X-Forwarded-For только когда запрос пришёл от доверенного прокси.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_ENTRIES = 5000;

function prune(now: number): void {
  if (buckets.size < MAX_ENTRIES) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export interface RateLimitOptions {
  /** Максимум запросов в окне. */
  limit?: number;
  /** Длина окна в миллисекундах. */
  windowMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/** Извлекает IP клиента из запроса. */
export function getClientIp(request: Request, clientAddress?: string): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return clientAddress || 'unknown';
}

/**
 * Проверяет и инкрементирует счётчик.
 * Вызывать один раз на запрос — успешный или нет: попытки тоже считаются.
 */
export function checkRateLimit(
  ip: string,
  options: RateLimitOptions = {},
  now = Date.now(),
): RateLimitResult {
  const limit = options.limit ?? 5;
  const windowMs = options.windowMs ?? 10 * 60 * 1000;

  prune(now);

  const bucket = buckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(ip, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSec: 0 };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  return { allowed: true, remaining: limit - bucket.count, retryAfterSec: 0 };
}

/** Сброс счётчика — нужен только тестам. */
export function resetRateLimit(ip?: string): void {
  if (ip) buckets.delete(ip);
  else buckets.clear();
}
