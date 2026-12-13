/**
 * Серверный клиент PocketBase.
 * Только сервер: модуль читает переменные окружения и не должен попадать в бандл клиента.
 * Все сетевые вызовы обёрнуты в try/catch — при недоступности PB сайт отдаёт
 * локальный контент из src/lib/content.ts (AGENTS.md, п.5).
 */

import { menuSeed, eventSeed, reviewSeed, type MenuItem, type EventItem, type Review } from './content';
import { env } from './env';

// Читаем в рантайме: в Docker/Render сборка и запуск разнесены (см. src/lib/env.ts).
const PB_URL = (env('POCKETBASE_URL') || 'http://127.0.0.1:8090').replace(/\/+$/, '');
const TIMEOUT_MS = 2500;

export type { MenuItem, EventItem, Review };

export interface PBList<T> {
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
  items: T[];
}

/** Запись коллекции PocketBase в том виде, в каком она приходит по API. */
export interface PBRecord {
  id: string;
  collectionId?: string;
  collectionName?: string;
  created?: string;
  updated?: string;
  [key: string]: unknown;
}

class PocketBaseError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status = 0, data: unknown = null) {
    super(message);
    this.name = 'PocketBaseError';
    this.status = status;
    this.data = data;
  }
}

/** Низкоуровневый запрос с таймаутом. Бросает PocketBaseError при любой проблеме. */
async function request<T>(
  path: string,
  init: RequestInit & { query?: Record<string, string | number | boolean | undefined> } = {},
): Promise<T> {
  const { query, ...rest } = init;
  const url = new URL(`${PB_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...rest,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
        ...(rest.headers ?? {}),
      },
    });

    const text = await response.text();
    const payload = text ? safeParse(text) : null;

    if (!response.ok) {
      throw new PocketBaseError(
        `PocketBase ${response.status} ${path}`,
        response.status,
        payload,
      );
    }
    return payload as T;
  } catch (error) {
    if (error instanceof PocketBaseError) throw error;
    throw new PocketBaseError(
      error instanceof Error ? error.message : 'PocketBase недоступен',
    );
  } finally {
    clearTimeout(timer);
  }
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export function isPocketBaseError(error: unknown): error is PocketBaseError {
  return error instanceof PocketBaseError;
}

/** Публичный список записей коллекции. */
export async function listRecords<T extends PBRecord>(
  collection: string,
  options: {
    filter?: string;
    sort?: string;
    perPage?: number;
    page?: number;
    expand?: string;
  } = {},
): Promise<PBList<T>> {
  return request<PBList<T>>(`/api/collections/${collection}/records`, {
    query: {
      filter: options.filter,
      sort: options.sort,
      perPage: options.perPage ?? 50,
      page: options.page ?? 1,
      expand: options.expand,
    },
  });
}

/** Публичное создание записи (правила коллекции решают, разрешено ли). */
export async function createRecord<T extends PBRecord>(
  collection: string,
  body: Record<string, unknown>,
): Promise<T> {
  return request<T>(`/api/collections/${collection}/records`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/* ── Нормализация записей PB → доменные типы ───────────────────────── */

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}
function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
function bool(value: unknown): boolean {
  return value === true;
}
function arr(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

export function toMenuItem(record: PBRecord): MenuItem | null {
  const title = str(record.title);
  const slug = str(record.slug);
  if (!title || !slug) return null;
  return {
    id: record.id,
    slug,
    title,
    category: (['seasonal', 'main', 'coffee', 'dessert'].includes(str(record.category))
      ? str(record.category)
      : 'main') as MenuItem['category'],
    description: str(record.description),
    composition: arr(record.composition),
    allergens: arr(record.allergens),
    weight: str(record.weight),
    price: num(record.price) ?? 0,
    image: str(record.image) || null,
    isHit: bool(record.is_hit),
    isSeasonal: bool(record.is_seasonal) || str(record.category) === 'seasonal',
    calories: num(record.calories),
    protein: num(record.protein),
    fat: num(record.fat),
    carbs: num(record.carbs),
    sort: num(record.sort) ?? 100,
    available: record.available === undefined ? true : bool(record.available),
  };
}

export function toEvent(record: PBRecord): EventItem | null {
  const title = str(record.title);
  const slug = str(record.slug);
  if (!title || !slug) return null;
  return {
    id: record.id,
    slug,
    title,
    subtitle: str(record.subtitle),
    description: str(record.description),
    startsAt: str(record.starts_at) || null,
    endsAt: str(record.ends_at) || null,
    price: num(record.price),
    seats: num(record.seats),
    image: str(record.image) || null,
    bookingUrl: str(record.booking_url) || null,
  };
}

export function toReview(record: PBRecord): Review | null {
  const author = str(record.author);
  const text = str(record.text);
  if (!author || !text) return null;
  const rating = num(record.rating);
  return {
    id: record.id,
    author,
    text,
    rating: rating === null ? 5 : Math.min(5, Math.max(1, Math.round(rating))),
    visitDate: str(record.visit_date) || null,
    createdAt: str(record.created) || null,
  };
}

/* ── Публичные выборки с фолбэком на локальный контент ─────────────── */

export async function getMenuItems(): Promise<MenuItem[]> {
  try {
    const list = await listRecords<PBRecord>('menu_items', {
      filter: 'available = true',
      sort: 'sort',
      perPage: 200,
    });
    const items = list.items.map(toMenuItem).filter((x): x is MenuItem => x !== null);
    if (items.length > 0) return items;
  } catch {
    // PB недоступен — отдаём статичный набор, страница не падает.
  }
  return menuSeed;
}

export async function getMenuItemBySlug(slug: string): Promise<MenuItem | null> {
  try {
    const list = await listRecords<PBRecord>('menu_items', {
      filter: `slug = "${slug.replace(/"/g, '')}"`,
      perPage: 1,
    });
    const item = list.items.map(toMenuItem).find((x): x is MenuItem => x !== null);
    if (item) return item;
  } catch {
    // фолбэк ниже
  }
  return menuSeed.find((item) => item.slug === slug) ?? null;
}

export async function getEvents(): Promise<EventItem[]> {
  try {
    const list = await listRecords<PBRecord>('events', { sort: 'starts_at', perPage: 100 });
    const items = list.items.map(toEvent).filter((x): x is EventItem => x !== null);
    if (items.length > 0) return items;
  } catch {
    // фолбэк
  }
  return eventSeed;
}

export async function getEventBySlug(slug: string): Promise<EventItem | null> {
  try {
    const list = await listRecords<PBRecord>('events', {
      filter: `slug = "${slug.replace(/"/g, '')}"`,
      perPage: 1,
    });
    const item = list.items.map(toEvent).find((x): x is EventItem => x !== null);
    if (item) return item;
  } catch {
    // фолбэк
  }
  return eventSeed.find((item) => item.slug === slug) ?? null;
}

export async function getApprovedReviews(limit = 12): Promise<Review[]> {
  try {
    const list = await listRecords<PBRecord>('reviews', {
      filter: 'approved = true',
      sort: '-created',
      perPage: limit,
    });
    const items = list.items.map(toReview).filter((x): x is Review => x !== null);
    if (items.length > 0) return items;
  } catch {
    // фолбэк
  }
  return reviewSeed.slice(0, limit);
}
