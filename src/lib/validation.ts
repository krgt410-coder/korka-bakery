/**
 * Валидация форм брони и отзыва — общая для клиента и сервера.
 * Правило: сервер никогда не доверяет клиенту и перепроверяет всё заново.
 */

export interface BookingInput {
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: number;
  comment: string;
  pdConsent: boolean;
  honeypot: string;
}

export interface ReviewInput {
  author: string;
  text: string;
  rating: number;
  visitDate: string;
  pdConsent: boolean;
  honeypot: string;
}

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export interface ValidationResult<T, K extends string> {
  ok: boolean;
  data?: T;
  errors: FieldErrors<K>;
}

/* ── Базовые санитайзеры ────────────────────────────────────────────── */

/** Убирает управляющие символы и лишние пробелы, обрезает длину. */
export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/** Экранирование для случаев, когда строка всё же попадает в HTML. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Нормализация телефона РФ: только цифры, ведущая 8 → 7, длина 11. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  let normalized = digits;
  if (normalized.length === 11 && normalized.startsWith('8')) {
    normalized = `7${normalized.slice(1)}`;
  }
  if (normalized.length === 10 && normalized.startsWith('9')) {
    normalized = `7${normalized}`;
  }
  if (normalized.length !== 11 || !normalized.startsWith('7')) return null;
  // Российские мобильные/городские: код города или оператора не начинается с 0
  if (normalized[1] === '0') return null;
  return normalized;
}

export function formatPhone(normalized: string): string {
  const d = normalized.replace(/\D/g, '');
  if (d.length !== 11) return normalized;
  return `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9, 11)}`;
}

/* ── Дата и время ───────────────────────────────────────────────────── */

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return false;
  return date.toISOString().slice(0, 10) === value;
}

/** Дата не раньше сегодняшнего дня (бронь). */
export function isFutureOrToday(value: string, now = new Date()): boolean {
  if (!isIsoDate(value)) return false;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(`${value}T00:00:00`);
  return target.getTime() >= today.getTime();
}

/** Дата не позже сегодняшнего дня (визит в отзыве). */
export function isPastOrToday(value: string, now = new Date()): boolean {
  if (!isIsoDate(value)) return false;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(`${value}T00:00:00`);
  return target.getTime() <= today.getTime();
}

export function isWithinDays(value: string, days: number, now = new Date()): boolean {
  if (!isIsoDate(value)) return false;
  const limit = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  const target = new Date(`${value}T00:00:00`);
  return target.getTime() <= limit.getTime();
}

export function isValidTime(value: string): boolean {
  return TIME_RE.test(value);
}

/* ── Бронь ──────────────────────────────────────────────────────────── */

export const BOOKING_LIMITS = {
  nameMin: 2,
  nameMax: 60,
  commentMax: 600,
  guestsMin: 1,
  guestsMax: 20,
  horizonDays: 60,
} as const;

export function validateBooking(
  raw: unknown,
  now = new Date(),
): ValidationResult<BookingInput, keyof BookingInput> {
  const errors: FieldErrors<keyof BookingInput> = {};
  const input = (raw ?? {}) as Record<string, unknown>;

  const name = cleanText(input.name, BOOKING_LIMITS.nameMax);
  if (name.length < BOOKING_LIMITS.nameMin) {
    errors.name = 'Укажите имя — от двух до шестидесяти символов.';
  } else if (!/^[А-Яа-яЁёA-Za-z\s'’-]+$/u.test(name)) {
    errors.name = 'Имя может содержать только буквы, пробел и дефис.';
  }

  const phoneRaw = typeof input.phone === 'string' ? input.phone : '';
  const phone = normalizePhone(phoneRaw) ?? '';
  if (!phone) {
    errors.phone = 'Телефон в формате +7 (999) 123-45-67.';
  }

  const date = typeof input.date === 'string' ? input.date : '';
  if (!isIsoDate(date)) {
    errors.date = 'Выберите дату.';
  } else if (!isFutureOrToday(date, now)) {
    errors.date = 'Дата уже прошла — выберите другую.';
  } else if (!isWithinDays(date, BOOKING_LIMITS.horizonDays, now)) {
    errors.date = `Бронируем не дальше, чем на ${BOOKING_LIMITS.horizonDays} дней вперёд.`;
  }

  const time = typeof input.time === 'string' ? input.time : '';
  if (!isValidTime(time)) {
    errors.time = 'Выберите время.';
  }

  const guests = Number(input.guests);
  if (!Number.isFinite(guests) || !Number.isInteger(guests)) {
    errors.guests = 'Укажите количество гостей.';
  } else if (guests < BOOKING_LIMITS.guestsMin || guests > BOOKING_LIMITS.guestsMax) {
    errors.guests =
      `От ${BOOKING_LIMITS.guestsMin} до ${BOOKING_LIMITS.guestsMax} гостей. ` +
      'Для большей компании позвоните нам.';
  }

  const comment = cleanText(input.comment, BOOKING_LIMITS.commentMax);

  const pdConsent = input.pdConsent === true;

  // Honeypot: скрытое поле должно приходить пустым. Если заполнено — это бот.
  const honeypot = typeof input.honeypot === 'string' ? input.honeypot.trim() : '';
  if (honeypot !== '') {
    errors.honeypot = 'Форма отклонена.';
  }

  if (!pdConsent) {
    errors.pdConsent = 'Без согласия на обработку персональных данных мы не можем принять заявку.';
  }

  const ok = Object.keys(errors).length === 0;
  return {
    ok,
    errors,
    data: ok ? { name, phone, date, time, guests, comment, pdConsent, honeypot } : undefined,
  };
}

/* ── Отзыв ──────────────────────────────────────────────────────────── */

export const REVIEW_LIMITS = {
  authorMin: 2,
  authorMax: 40,
  textMin: 20,
  textMax: 1200,
} as const;

export function validateReview(
  raw: unknown,
  now = new Date(),
): ValidationResult<ReviewInput, keyof ReviewInput> {
  const errors: FieldErrors<keyof ReviewInput> = {};
  const input = (raw ?? {}) as Record<string, unknown>;

  const author = cleanText(input.author, REVIEW_LIMITS.authorMax);
  if (author.length < REVIEW_LIMITS.authorMin) {
    errors.author = 'Как вас подписать? От двух до сорока символов.';
  }

  const text = cleanText(input.text, REVIEW_LIMITS.textMax);
  if (text.length < REVIEW_LIMITS.textMin) {
    errors.text = `Расскажите чуть подробнее — минимум ${REVIEW_LIMITS.textMin} символов.`;
  }

  const ratingRaw = Number(input.rating);
  const rating = Number.isFinite(ratingRaw) ? Math.round(ratingRaw) : 0;
  if (rating < 1 || rating > 5) {
    errors.rating = 'Оценка — от одной до пяти звёзд.';
  }

  let visitDate = '';
  if (typeof input.visitDate === 'string' && input.visitDate !== '') {
    if (!isIsoDate(input.visitDate) || !isPastOrToday(input.visitDate, now)) {
      errors.visitDate = 'Дата визита указана неверно.';
    } else {
      visitDate = input.visitDate;
    }
  }

  const pdConsent = input.pdConsent === true;
  if (!pdConsent) {
    errors.pdConsent = 'Нужно согласие на обработку персональных данных.';
  }

  const honeypot = typeof input.honeypot === 'string' ? input.honeypot.trim() : '';
  if (honeypot !== '') {
    errors.honeypot = 'Форма отклонена.';
  }

  const ok = Object.keys(errors).length === 0;
  return {
    ok,
    errors,
    data: ok ? { author, text, rating, visitDate, pdConsent, honeypot } : undefined,
  };
}
