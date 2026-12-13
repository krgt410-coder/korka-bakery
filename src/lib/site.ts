/**
 * Единый источник данных о заведении.
 * Реквизиты владельца обязательны в подвале всех страниц (AGENTS.md, п.4).
 * Значения — демонстрационные: это портфолио-кейс, а не действующая пекарня.
 */

export const site = {
  name: 'Корка',
  tagline: 'Ремесленная пекарня и кофейня в Артплее',
  legalName: 'ООО «Корка»',
  ogrn: '1237700456789',
  inn: '7723456789',
  kpp: '772301001',
  legalAddress: '105120, г. Москва, ул. Нижняя Сыромятническая, д. 10, стр. 9, пом. 14',
  actualAddress: 'г. Москва, ул. Нижняя Сыромятническая, д. 10, стр. 9',
  phone: '+7 (495) 780-31-64',
  phoneHref: '+74957803164',
  email: 'hello@korka.bakery',
  bookingEmail: 'booking@korka.bakery',
  domain: 'korka.bakery',
  hours: [
    { days: 'Пн — Пт', time: '07:30 — 21:00' },
    { days: 'Сб — Вс', time: '08:30 — 22:00' },
  ],
  hoursShort: 'Пн–Пт 07:30–21:00, Сб–Вс 08:30–22:00',
  coords: { lat: 55.7326, lng: 37.6668 },
  mapUrl:
    'https://yandex.ru/map-widget/v1/?ll=37.6668%2C55.7326&z=17&pt=37.6668,55.7326,pm2rdm',
  mapLink: 'https://yandex.ru/maps/?ll=37.6668%2C55.7326&z=17',
  gisLink: 'https://2gis.ru/moscow/search/%D0%9A%D0%BE%D1%80%D0%BA%D0%B0',
  reviewsLink: 'https://yandex.ru/maps/?ll=37.6668%2C55.7326&z=17',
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

/** Пометка для портфолио-демо в подвале. */
export const demoNotice =
  'Демонстрационный проект для портфолио. Юридическая обвязка (152-ФЗ, 54-ФЗ) и архитектура подготовлены для боевого запуска.';
