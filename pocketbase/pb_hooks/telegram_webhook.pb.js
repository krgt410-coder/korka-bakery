/// <reference path="../pb_data/types.d.ts" />
/**
 * Telegram webhook для бота заведения.
 *
 * Маршрут: POST /api/telegram/webhook
 * Проверка: заголовок X-Telegram-Bot-Api-Secret-Token должен совпадать
 * с TELEGRAM_WEBHOOK_SECRET (устанавливается при setWebhook).
 * (AGENTS.md, п.3)
 */

routerAdd('POST', '/api/telegram/webhook', (c) => {
  const secret = $os.getenv('TELEGRAM_WEBHOOK_SECRET');
  const provided = c.request().header.get('X-Telegram-Bot-Api-Secret-Token');

  if (!secret) {
    console.error('[telegram] TELEGRAM_WEBHOOK_SECRET не задан — webhook отключён');
    return c.json(503, { ok: false, error: 'webhook not configured' });
  }

  if (!provided || provided !== secret) {
    console.warn('[telegram] отклонён запрос с неверным секретом');
    return c.json(403, { ok: false, error: 'forbidden' });
  }

  let update;
  try {
    update = $apis.requestInfo(c).data;
  } catch (err) {
    return c.json(400, { ok: false, error: 'bad request' });
  }

  const callback = update && update.callback_query;
  if (!callback) {
    // Прочие апдейты (сообщения, команды) игнорируем, но отвечаем 200,
    // чтобы Telegram не повторял доставку.
    return c.json(200, { ok: true });
  }

  const data = callback.data || '';
  const match = /^booking:(confirm|cancel):([a-z0-9]{15})$/i.exec(data);
  if (!match) {
    answerCallback(callback.id, 'Неизвестное действие');
    return c.json(200, { ok: true });
  }

  const action = match[1];
  const bookingId = match[2];
  const status = action === 'confirm' ? 'confirmed' : 'cancelled';

  let booking;
  try {
    booking = $app.findRecordById('bookings', bookingId);
  } catch (err) {
    answerCallback(callback.id, 'Заявка не найдена');
    return c.json(200, { ok: true });
  }

  if (booking.getString('status') === 'cancelled' && action === 'confirm') {
    answerCallback(callback.id, 'Заявка уже отменена');
    return c.json(200, { ok: true });
  }

  booking.set('status', status);
  try {
    $app.save(booking);
  } catch (err) {
    console.error(`[telegram] не удалось сохранить статус: ${err}`);
    answerCallback(callback.id, 'Ошибка сохранения');
    return c.json(200, { ok: true });
  }

  const name = booking.getString('name');
  const label = status === 'confirmed' ? 'подтверждена' : 'отменена';
  answerCallback(callback.id, `Бронь ${name} ${label}`);

  // Обновляем подпись сообщения, чтобы в чате была актуальная история.
  const chatId = callback.message && callback.message.chat && callback.message.chat.id;
  const messageId = callback.message && callback.message.message_id;
  if (chatId && messageId) {
    editMessageReplyMarkup(chatId, messageId, status === 'confirmed' ? '✅ Подтверждено' : '✖️ Отменено');
  }

  return c.json(200, { ok: true });
});

function botToken() {
  return $os.getenv('TELEGRAM_BOT_TOKEN') || '';
}

function answerCallback(callbackId, text) {
  const token = botToken();
  if (!token) return;
  try {
    $http.send({
      url: `https://api.telegram.org/bot${token}/answerCallbackQuery`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callback_query_id: callbackId, text: text, show_alert: false }),
      timeout: 8,
    });
  } catch (err) {
    console.error(`[telegram] answerCallbackQuery: ${err}`);
  }
}

function editMessageReplyMarkup(chatId, messageId, note) {
  const token = botToken();
  if (!token) return;
  try {
    $http.send({
      url: `https://api.telegram.org/bot${token}/editMessageReplyMarkup`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        reply_markup: { inline_keyboard: [[{ text: note, callback_data: 'noop' }]] },
      }),
      timeout: 8,
    });
  } catch (err) {
    console.error(`[telegram] editMessageReplyMarkup: ${err}`);
  }
}

/**
 * Регистрация webhook при старте приложения (идемпотентно).
 * Укажите публичный URL сайта в переменной окружения SITE_URL.
 * PocketBase 0.23: хук называется onBootstrap (onAfterBootstrap удалён).
 */
onBootstrap((e) => {
  e.next();

  const token = $os.getenv('TELEGRAM_BOT_TOKEN');
  const secret = $os.getenv('TELEGRAM_WEBHOOK_SECRET');
  const siteUrl = $os.getenv('SITE_URL');

  if (!token || !secret || !siteUrl) {
    console.log('[telegram] переменные окружения не заданы — webhook не регистрируем');
    return;
  }

  try {
    const res = $http.send({
      url: `https://api.telegram.org/bot${token}/setWebhook`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: `${siteUrl.replace(/\/$/, '')}/api/telegram/webhook`,
        secret_token: secret,
        allowed_updates: ['callback_query'],
        drop_pending_updates: true,
      }),
      timeout: 10,
    });
    console.log(`[telegram] setWebhook: ${res.statusCode}`);
  } catch (err) {
    console.error(`[telegram] setWebhook недоступен: ${err}`);
  }
});