/**
 * Отправка заявки в Telegram. Только сервер: токен никогда не покидает .env
 * (AGENTS.md, п.2). Inline-кнопки подтверждения обрабатывает
 * pocketbase/pb_hooks/telegram_webhook.pb.js.
 */

import { env } from './env';

interface BookingNotification {
  id: string | null;
  name: string;
  phone: string;
  phone_display?: string;
  date: string;
  time: string;
  guests: number;
  comment?: string;
}

function escapeForTelegram(value: string): string {
  return value.replace(/([_*[\]()~`>#+\-=|{}.!])/g, '\\$1');
}

export async function notifyTelegramBooking(booking: BookingNotification): Promise<boolean> {
  const token = env('TELEGRAM_BOT_TOKEN');
  const chatId = env('TELEGRAM_CHAT_ID');

  if (!token || !chatId) {
    // В разработке переменных нет — это нормально.
    console.info('[telegram] TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID не заданы, уведомление пропущено.');
    return false;
  }

  const lines = [
    'Новая бронь — ' + escapeForTelegram(`${booking.date} в ${booking.time}`),
    '',
    'Имя: ' + escapeForTelegram(booking.name),
    'Телефон: ' + escapeForTelegram(booking.phone_display ?? booking.phone),
    'Гостей: ' + String(booking.guests),
    booking.comment ? 'Комментарий: ' + escapeForTelegram(booking.comment) : null,
    '',
    'ID: ' + escapeForTelegram(booking.id ?? '—'),
  ].filter((line): line is string => line !== null);

  const keyboard = booking.id
    ? {
        inline_keyboard: [
          [
            { text: 'Подтвердить', callback_data: `booking:confirm:${booking.id}` },
            { text: 'Отменить', callback_data: `booking:cancel:${booking.id}` },
          ],
        ],
      }
    : undefined;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join('\n'),
        parse_mode: 'MarkdownV2',
        reply_markup: keyboard,
        disable_web_page_preview: true,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const body = await response.text();
      console.error('[telegram] sendMessage: ', response.status, body.slice(0, 300));
      return false;
    }

    return true;
  } catch (error) {
    console.error('[telegram] сеть:', error);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
