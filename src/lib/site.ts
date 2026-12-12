/**
 * Единый источник данных о заведении.
 * Реквизиты владельца обязательны в подвале всех страниц (AGENTS.md, п.4).
 * Значения — заготовка: владелец заменяет их на реальные перед публикацией.
 */

export const site = {
  name: 'Полдень',
  tagline: 'Гастропроект и кофейня на Покровке',
  legalName: 'ООО «Полдень»',
  ogrn: '1237700123456',
  inn: '7701234567',
  kpp: '770101001',
  legalAddress: '101000, г. Москва, ул. Покровка, д. 14, стр. 1, пом. 3',
  actualAddress: 'г. Москва, ул. Покровка, д. 14, стр. 1',
  phone: '+7 (495) 120-45-18',
  phoneHref: '+74951204518',
  email: 'hello@poluden.example',
  bookingEmail: 'booking@poluden.example',
  domain: 'poluden.example',
  hours: [
    { days: 'Пн — Чт', time: '08:00 — 22:00' },
    { days: 'Пт — Сб', time: '08:00 — 00:00' },
    { days: 'Вс', time: '09:00 — 21:00' },
  ],
  hoursShort: 'Пн–Чт 08:00–22:00, Пт–Сб 08:00–00:00, Вс 09:00–21:00',
  coords: { lat: 55.7592, lng: 37.6423 },
  mapUrl:
    'https://yandex.ru/map-widget/v1/?ll=37.6423%2C55.7592&z=17&pt=37.6423,55.7592,pm2rdm',
  mapLink: 'https://yandex.ru/maps/?ll=37.6423%2C55.7592&z=17',
  gisLink: 'https://2gis.ru/moscow/search/%D0%9F%D0%BE%D0%BB%D0%B4%D0%B5%D0%BD%D1%8C',
  reviewsLink: 'https://yandex.ru/maps/?ll=37.6423%2C55.7592&z=17',
  socials: [
    { label: 'Telegram', href: 'https://t.me/' },
    { label: 'ВКонтакте', href: 'https://vk.com/' },
  ],
  /** Версия политики обработки ПДн — пишется в каждую заявку (152-ФЗ). */
  privacyVersion: '2026-01-01',
} as const;

export const navigation = [
  { label: 'Меню', href: '/menu' },
  { label: 'Афиша', href: '/afisha' },
  { label: 'О нас', href: '/about' },
  { label: 'Контакты', href: '/contacts' },
  { label: 'Отзывы', href: '/reviews' },
] as const;

export const legalLinks = [
  { label: 'Политика обработки ПДн', href: '/legal/privacy' },
  { label: 'Согласие на обработку ПДн', href: '/legal/consent' },
  { label: 'Публичная оферта', href: '/legal/offer' },
] as const;
