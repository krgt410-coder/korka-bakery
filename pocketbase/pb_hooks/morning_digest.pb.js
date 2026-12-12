/// <reference path="../pb_data/types.d.ts" />
/**
 * Утренний дайджест для администраторов.
 *
 * Каждый день в 08:00 по локальному времени сервера собираем:
 *   • заявки на сегодня;
 *   • неподтверждённые заявки на будущее;
 *   • отзывы на модерации.
 * Отправляем в Telegram; если бот не настроен — письмом на ADMIN_EMAIL.
 * (AGENTS.md, п.1: вся логика уведомлений — в хуках PocketBase.)
 */

cronAdd('morningDigest', '0 8 * * *', () => {
  const today = new Date().toISOString().slice(0, 10);

  let todayBookings = [];
  let pending = [];
  let pendingReviews = [];

  try {
    todayBookings = $app.findRecordsByFilter(
      'bookings',
      'date = {:date} && status != "cancelled"',
      'time',
      100,
      0,
      { date: today },
    );
  } catch (err) {
    console.error(`[digest] не удалось прочитать заявки на сегодня: ${err}`);
  }

  try {
    pending = $app.findRecordsByFilter(
      'bookings',
      'status = "new" && date > {:date}',
      'date, time',
      50,
      0,
      { date: today },
    );
  } catch (err) {
    console.error(`[digest] не удалось прочитать неподтверждённые заявки: ${err}`);
  }

  try {
    pendingReviews = $app.findRecordsByFilter(
      'reviews',
      'approved = false',
      '-created',
      20,
      0,
    );
  } catch (err) {
    console.error(`[digest] не удалось прочитать отзывы: ${err}`);
  }

  const lines = [`Утренняя сводка — ${today}`, ''];

  lines.push(`Сегодня за столами (${todayBookings.length}):`);
  if (todayBookings.length === 0) {
    lines.push('  — заявок нет');
  } else {
    for (const booking of todayBookings) {
      const status = booking.getString('status');
      const mark = status === 'confirmed' ? '✓' : '·';
      lines.push(
        `  ${mark} ${booking.getString('time')} — ${booking.getString('name')}, ` +
        `${booking.getInt('guests')} чел., ${booking.getString('phone_display') || booking.getString('phone')}`,
      );
    }
  }

  lines.push('');
  lines.push(`Ждут подтверждения (${pending.length}):`);
  if (pending.length === 0) {
    lines.push('  — нет');
  } else {
    for (const booking of pending.slice(0, 10)) {
      lines.push(
        `  · ${booking.getString('date')} ${booking.getString('time')} — ` +
        `${booking.getString('name')}, ${booking.getInt('guests')} чел.`,
      );
    }
  }

  lines.push('');
  lines.push(`Отзывы на модерации (${pendingReviews.length}):`);
  if (pendingReviews.length === 0) {
    lines.push('  — нет');
  } else {
    for (const review of pendingReviews.slice(0, 5)) {
      lines.push(`  · ${review.getString('author')}, ${review.getInt('rating')}/5 — ${review.getString('text').slice(0, 80)}…`);
    }
  }

  const text = lines.join('\n');
  sendDigest(text);
});

function sendDigest(text) {
  const token = $os.getenv('TELEGRAM_BOT_TOKEN');
  const chatId = $os.getenv('TELEGRAM_CHAT_ID');

  if (token && chatId) {
    try {
      $http.send({
        url: `https://api.telegram.org/bot${token}/sendMessage`,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: text, disable_web_page_preview: true }),
        timeout: 10,
      });
      console.log('[digest] сводка отправлена в Telegram');
      return;
    } catch (err) {
      console.error(`[digest] Telegram недоступен: ${err}`);
    }
  }

  const to = $os.getenv('ADMIN_EMAIL') || $os.getenv('SMTP_FROM');
  if (!to) {
    console.log('[digest] получатель не задан — сводка не отправлена');
    console.log(text);
    return;
  }

  try {
    const message = new MailerMessage({
      from: { address: $os.getenv('SMTP_FROM') || to, name: 'Полдень' },
      to: [{ address: to }],
      subject: `Утренняя сводка — ${new Date().toISOString().slice(0, 10)}`,
      text: text,
    });
    $app.newMailClient().send(message);
    console.log('[digest] сводка отправлена письмом');
  } catch (err) {
    console.error(`[digest] SMTP недоступен: ${err}`);
    console.log(text);
  }
}
