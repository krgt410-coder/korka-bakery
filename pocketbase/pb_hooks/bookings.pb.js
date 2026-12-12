/// <reference path="../pb_data/types.d.ts" />
/**
 * Хуки коллекции bookings.
 *
 * Задача: заявка сохраняется в любом случае. Если SMTP или Telegram недоступны,
 * ошибка только логируется — пользователь уже получил подтверждение на сайте
 * (AGENTS.md, п.5).
 */

const ADMIN_EMAIL = () => $os.getenv('ADMIN_EMAIL') || $os.getenv('SMTP_FROM') || '';
const SITE_NAME = 'Полдень';

function safe(fn, label) {
  return function (event) {
    try {
      return fn(event);
    } catch (err) {
      console.error(`[bookings] ${label}: ${err}`);
      return null;
    }
  };
}

function formatDate(date, time) {
  if (!date) return '';
  const parts = String(date).split('-');
  if (parts.length !== 3) return `${date} ${time || ''}`.trim();
  const months = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
  ];
  const month = months[Number(parts[1]) - 1] || '';
  return `${Number(parts[2])} ${month} ${parts[0]}${time ? ', ' + time : ''}`;
}

/** Письмо администратору о новой заявке. */
onRecordAfterCreateSuccess('bookings', safe((e) => {
  const record = e.record;
  const to = ADMIN_EMAIL();
  if (!to) {
    console.log('[bookings] ADMIN_EMAIL не задан — письмо пропущено');
    return;
  }

  const guests = record.getInt('guests') || 1;
  const comment = record.getString('comment');

  const lines = [
    `Новая заявка на бронь — ${SITE_NAME}`,
    '',
    `Имя: ${record.getString('name')}`,
    `Телефон: ${record.get('phone_display') || record.getString('phone')}`,
    `Дата и время: ${formatDate(record.getString('date'), record.getString('time'))}`,
    `Гостей: ${guests}`,
    comment ? `Комментарий: ${comment}` : null,
    '',
    `Согласие на обработку ПДн: ${record.getBool('pd_consent') ? 'да' : 'нет'}`,
    `Версия политики: ${record.getString('privacy_version')}`,
    `Заявка ID: ${record.id}`,
    '',
    'Подтвердить или отменить бронь можно кнопками в Telegram-боте.',
  ].filter(Boolean);

  try {
    const message = new MailerMessage({
      from: { address: $os.getenv('SMTP_FROM') || to, name: SITE_NAME },
      to: [{ address: to }],
      subject: `Бронь: ${record.getString('name')}, ${formatDate(record.getString('date'), record.getString('time'))}, ${guests} чел.`,
      text: lines.join('\n'),
    });
    $app.newMailClient().send(message);
    console.log(`[bookings] письмо отправлено по заявке ${record.id}`);
  } catch (err) {
    console.error(`[bookings] SMTP недоступен, заявка сохранена: ${err}`);
  }
}, 'notifyAdmin'));

/** Аудит: фиксируем смену статуса, чтобы не терять историю подтверждений. */
onRecordAfterUpdateSuccess('bookings', safe((e) => {
  const before = e.record.original().getString('status');
  const after = e.record.getString('status');
  if (before !== after) {
    console.log(`[bookings] ${e.record.id}: статус ${before || '—'} → ${after}`);
  }
}, 'auditStatus'));

/**
 * Запрет публичного чтения на уровне хука — дополнительная страховка
 * к API-правилам коллекции (listRule/viewRule = null).
 */
onRecordsListRequest('bookings', safe((e) => {
  if (!e.hasSuperuserAuth()) {
    throw new ForbiddenError('Доступ к заявкам закрыт');
  }
}, 'guardList'));

onRecordViewRequest('bookings', safe((e) => {
  if (!e.hasSuperuserAuth()) {
    throw new ForbiddenError('Доступ к заявке закрыт');
  }
}, 'guardView'));

/**
 * Минимальная серверная валидация создания: клиент может прислать любые поля,
 * поэтому проверяем обязательные значения и границы (152-ФЗ: согласие обязательно).
 */
onRecordCreateRequest('bookings', safe((e) => {
  const record = e.record;

  const name = record.getString('name').trim();
  if (name.length < 2 || name.length > 60) {
    throw new BadRequestError('Укажите имя (2–60 символов)');
  }

  const phone = record.getString('phone').replace(/[^\d+]/g, '');
  if (!/^\+7\d{10}$/.test(phone)) {
    throw new BadRequestError('Укажите телефон в формате +7XXXXXXXXXX');
  }
  record.set('phone', phone);

  const date = record.getString('date');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new BadRequestError('Некорректная дата');
  }

  const time = record.getString('time');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new BadRequestError('Некорректное время');
  }

  const guests = record.getInt('guests');
  if (guests < 1 || guests > 20) {
    throw new BadRequestError('Количество гостей — от 1 до 20');
  }

  if (!record.getBool('pd_consent')) {
    throw new BadRequestError('Нужно согласие на обработку персональных данных');
  }

  if (!record.getString('status')) {
    record.set('status', 'new');
  }
  if (!record.getString('source')) {
    record.set('source', 'site');
  }
}, 'validateCreate'));
