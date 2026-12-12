/**
 * POST /api/review — новый отзыв на модерацию.
 * Отзыв попадает в PocketBase с approved = false и не виден на сайте
 * до одобрения администратором.
 */

import type { APIRoute } from 'astro';
import { checkRateLimit, getClientIp } from '../../lib/rateLimit';
import { validateReview } from '../../lib/validation';
import { createRecord } from '../../lib/pocketbase';
import { site } from '../../lib/site';

export const prerender = false;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const ip = getClientIp(request, clientAddress);
  const limit = checkRateLimit(ip, { limit: 5, windowMs: 10 * 60 * 1000 });
  if (!limit.allowed) {
    return json(
      { ok: false, message: 'Слишком много сообщений. Попробуйте позже.' },
      429,
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, message: 'Некорректный формат запроса.' }, 400);
  }

  const result = validateReview(payload);
  if (!result.ok) {
    return json({ ok: false, errors: result.errors, message: 'Проверьте поля формы.' }, 422);
  }

  const data = result.data!;

  try {
    await createRecord('reviews', {
      author: data.author,
      text: data.text,
      rating: data.rating,
      visit_date: data.visitDate || null,
      approved: false,
      pd_consent: true,
      consent_timestamp: new Date().toISOString(),
      privacy_version: site.privacyVersion,
      source: 'site',
    });
  } catch (error) {
    console.error('[review] PocketBase недоступен:', error);
    return json(
      { ok: false, message: `Не получилось отправить отзыв. Напишите нам: ${site.email}.` },
      503,
    );
  }

  return json({
    ok: true,
    message: 'Спасибо. Отзыв ушёл на модерацию — опубликуем в течение дня.',
  });
};
