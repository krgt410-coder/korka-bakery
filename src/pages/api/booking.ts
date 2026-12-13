/**
 * POST /api/booking — создание брони.
 * Порядок: rate limit → валидация → запись в PocketBase → уведомление в Telegram.
 * Если Telegram недоступен, бронь всё равно сохраняется (AGENTS.md, п.5).
 */

import type { APIRoute } from 'astro';
import { checkRateLimit, getClientIp } from '../../lib/rateLimit';
import { validateBooking, formatPhone } from '../../lib/validation';
import { createRecord } from '../../lib/pocketbase';
import { site } from '../../lib/site';
import { notifyTelegramBooking } from '../../lib/telegram';
import { env } from '../../lib/env';

export const prerender = false;

const ALLOWED_ORIGINS = new Set(
  [env('SITE_URL'), env('PUBLIC_SITE_URL'), 'http://localhost:4321', 'http://127.0.0.1:4321'].filter(
    Boolean,
  ) as string[],
);

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  // Строгий CORS: только свой домен
  const origin = request.headers.get('origin');
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return json({ ok: false, message: 'Запрос с недоверенного источника отклонён.' }, 403);
  }

  const ip = getClientIp(request, clientAddress);
  const limit = checkRateLimit(ip, { limit: 5, windowMs: 10 * 60 * 1000 });
  if (!limit.allowed) {
    return new Response(
      JSON.stringify({
        ok: false,
        message: `Слишком много заявок. Попробуйте через ${Math.ceil(
          limit.retryAfterSec / 60,
        )} мин. или позвоните: ${site.phone}.`,
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Retry-After': String(limit.retryAfterSec),
        },
      },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, message: 'Некорректный формат запроса.' }, 400);
  }

  const result = validateBooking(payload);
  if (!result.ok) {
    return json({ ok: false, errors: result.errors, message: 'Проверьте поля формы.' }, 422);
  }

  const data = result.data!;

  const record = {
    name: data.name,
    phone: data.phone,
    phone_display: formatPhone(data.phone),
    date: data.date,
    time: data.time,
    guests: data.guests,
    comment: data.comment,
    status: 'new',
    source: 'site',
    // 152-ФЗ: фиксируем сам факт согласия, время и версию политики
    pd_consent: true,
    consent_timestamp: new Date().toISOString(),
    privacy_version: site.privacyVersion,
    // Резерв под ЮKassa (payment_status, payment_url, yookassa_payment_id,
    // prepayment_amount) намеренно не заполняем: правила коллекции запрещают
    // клиенту задавать эти поля, а шлюз не подключён (AGENTS.md, п.1).
  };

  let recordId: string | null = null;
  try {
    const created = await createRecord<{ id: string }>('bookings', record);
    recordId = created.id;
  } catch (error) {
    console.error('[booking] PocketBase недоступен:', error);
    // Не показываем пользователю техническую ошибку — просим позвонить.
    return json(
      {
        ok: false,
        message: `Не удалось сохранить заявку. Позвоните нам: ${site.phone} — примем вручную.`,
      },
      503,
    );
  }

  // Уведомление — best-effort. Ошибка не влияет на ответ пользователю.
  try {
    await notifyTelegramBooking({ ...record, id: recordId });
  } catch (error) {
    console.error('[booking] Telegram уведомление не отправлено:', error);
  }

  return json({
    ok: true,
    id: recordId,
    message: 'Заявка принята. Подтвердим по телефону в течение 15 минут.',
  });
};
