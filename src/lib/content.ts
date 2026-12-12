/**
 * Локальный контент-фолбэк.
 * Используется, пока PocketBase пуст или недоступен, и как seed-данные
 * для pb_schema.json (см. pocketbase/pb_schema.json).
 * Тексты предметные: состав, вес, температура, поставщик — без штампов.
 */

export type MenuCategory = 'seasonal' | 'main' | 'coffee' | 'dessert';

export interface MenuItem {
  id: string;
  slug: string;
  title: string;
  category: MenuCategory;
  description: string;
  composition: string[];
  allergens: string[];
  weight: string;
  price: number;
  image: string | null;
  isHit: boolean;
  isSeasonal: boolean;
  calories: number | null;
  protein: number | null;
  fat: number | null;
  carbs: number | null;
  sort: number;
  available: boolean;
}

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  startsAt: string | null;
  endsAt: string | null;
  price: number | null;
  seats: number | null;
  image: string | null;
  bookingUrl: string | null;
}

export interface Review {
  id: string;
  author: string;
  text: string;
  rating: number;
  visitDate: string | null;
  createdAt: string | null;
}

export const categoryLabels: Record<MenuCategory, string> = {
  seasonal: 'Сезонное',
  main: 'Основное',
  coffee: 'Кофе',
  dessert: 'Десерты',
};

export const menuSeed: MenuItem[] = [
  {
    id: 'seed-1',
    slug: 'grechka-s-gribami',
    title: 'Гречка с белыми грибами и луковым мармеладом',
    category: 'main',
    description:
      'Крупу из Тульской области варим на грибном бульоне 18 минут, а не до разваренности. Грибы обжариваем на топлёном масле до корочки, лук томим четыре часа с тимьяном и яблочным уксусом.',
    composition: [
      'гречка зелёная, Тульская область',
      'белые грибы, сушёные и свежие',
      'луковый мармелад с тимьяном',
      'топлёное масло',
      'петрушка',
    ],
    allergens: ['молоко'],
    weight: '290 г',
    price: 590,
    image: null,
    isHit: true,
    isSeasonal: false,
    calories: 412,
    protein: 14,
    fat: 17,
    carbs: 48,
    sort: 10,
    available: true,
  },
  {
    id: 'seed-2',
    slug: 'syrniki-iz-fermentirovannoy-riazhenki',
    title: 'Сырники из ферментированной ряженки',
    category: 'main',
    description:
      'Творог делаем сами из ряженки от фермы в Костромской области: отжимаем двое суток, поэтому сырники держат форму без муки. Подаём со сметаной 20% и вареньем из райских яблок.',
    composition: [
      'творог из ряженки, Костромская область',
      'яйцо',
      'сметана 20%',
      'варенье из райских яблок',
      'корица',
    ],
    allergens: ['молоко', 'яйцо'],
    weight: '240 г',
    price: 480,
    image: null,
    isHit: true,
    isSeasonal: false,
    calories: 368,
    protein: 21,
    fat: 18,
    carbs: 31,
    sort: 20,
    available: true,
  },
  {
    id: 'seed-3',
    slug: 'tartar-iz-govyadiny',
    title: 'Тартар из говядины с копчёным желтком',
    category: 'main',
    description:
      'Вырезка зернового откорма, рубим ножом перед подачей. Желток коптим на ольховой щепе 12 минут, заправка — дижонская горчица, каперсы и немного хрена.',
    composition: [
      'говяжья вырезка',
      'копчёный желток',
      'каперсы',
      'дижонская горчица',
      'хрен',
      'тосты из ржаного хлеба',
    ],
    allergens: ['яйцо', 'горчица', 'глютен'],
    weight: '180 г',
    price: 890,
    image: null,
    isHit: true,
    isSeasonal: false,
    calories: 340,
    protein: 28,
    fat: 22,
    carbs: 9,
    sort: 30,
    available: true,
  },
  {
    id: 'seed-4',
    slug: 'tykvennyy-sup-s-kopchenym-maslom',
    title: 'Тыквенный суп с копчёным маслом',
    category: 'seasonal',
    description:
      'Мускатная тыква из Астраханской области, запечённая целиком при 200 °C полтора часа. В тарелку — ложка копчёного сливочного масла и семечки, обжаренные с паприкой.',
    composition: [
      'тыква мускатная, Астраханская область',
      'овощной бульон',
      'сливки 11%',
      'копчёное сливочное масло',
      'тыквенные семечки',
    ],
    allergens: ['молоко'],
    weight: '300 г',
    price: 420,
    image: null,
    isHit: false,
    isSeasonal: true,
    calories: 246,
    protein: 5,
    fat: 14,
    carbs: 26,
    sort: 40,
    available: true,
  },
  {
    id: 'seed-5',
    slug: 'salat-s-pechenoy-svekly',
    title: 'Салат с печёной свёклой и козьим сыром',
    category: 'seasonal',
    description:
      'Свёклу запекаем в соли два часа — она получается плотной и сладкой. Козий сыр из Подмосковья, грецкий орех, заправка на медовом уксусе.',
    composition: [
      'свёкла, запечённая в соли',
      'козий сыр',
      'грецкий орех',
      'руккола',
      'медовый уксус',
    ],
    allergens: ['молоко', 'орехи'],
    weight: '210 г',
    price: 520,
    image: null,
    isHit: false,
    isSeasonal: true,
    calories: 298,
    protein: 11,
    fat: 21,
    carbs: 17,
    sort: 50,
    available: true,
  },
  {
    id: 'seed-6',
    slug: 'pastrama-iz-indeyki',
    title: 'Пастрами из индейки на ржаном тосте',
    category: 'main',
    description:
      'Филе индейки солим три дня, затем коптим на буковой щепе и томим при 68 °C шесть часов. Подаём на тосте из ржаного хлеба с солёным огурцом.',
    composition: [
      'индейка, филе',
      'ржаной хлеб',
      'солёный огурец',
      'горчичный майонез',
      'укроп',
    ],
    allergens: ['глютен', 'яйцо', 'горчица'],
    weight: '260 г',
    price: 640,
    image: null,
    isHit: false,
    isSeasonal: false,
    calories: 452,
    protein: 32,
    fat: 24,
    carbs: 27,
    sort: 60,
    available: true,
  },
  {
    id: 'seed-7',
    slug: 'flat-white',
    title: 'Флэт уайт',
    category: 'coffee',
    description:
      'Эспрессо 36 г на зерне из Эфиопии, обжарка под фильтр — 11 дней после даты обжарки. Молоко 3,2%, взбиваем до 55 °C, чтобы лактоза осталась сладкой.',
    composition: ['эспрессо 36 г', 'молоко 3,2%, 160 мл'],
    allergens: ['молоко'],
    weight: '200 мл',
    price: 290,
    image: null,
    isHit: true,
    isSeasonal: false,
    calories: 148,
    protein: 8,
    fat: 7,
    carbs: 12,
    sort: 100,
    available: true,
  },
  {
    id: 'seed-8',
    slug: 'filtrovyy-kofe-v60',
    title: 'Фильтровый кофе V60',
    category: 'coffee',
    description:
      'Каждый день разный лот. Сегодня — Руанда, промытая обработка, 15 г на 250 мл, вода 93 °C, пролив 2:45. Во вкусе красная смородина и чёрный чай.',
    composition: ['кофе молотый 15 г', 'вода 250 мл'],
    allergens: [],
    weight: '250 мл',
    price: 320,
    image: null,
    isHit: false,
    isSeasonal: true,
    calories: 3,
    protein: 0,
    fat: 0,
    carbs: 0,
    sort: 110,
    available: true,
  },
  {
    id: 'seed-9',
    slug: 'kapuchino',
    title: 'Капучино',
    category: 'coffee',
    description:
      'Классическая пропорция: эспрессо 30 г, молоко 120 мл, плотная пена 1 см. По просьбе делаем на альтернативном молоке — овсяном или миндальном.',
    composition: ['эспрессо 30 г', 'молоко 3,2%, 120 мл'],
    allergens: ['молоко'],
    weight: '180 мл',
    price: 270,
    image: null,
    isHit: false,
    isSeasonal: false,
    calories: 132,
    protein: 7,
    fat: 6,
    carbs: 11,
    sort: 120,
    available: true,
  },
  {
    id: 'seed-10',
    slug: 'matcha-latte',
    title: 'Матча-латте',
    category: 'coffee',
    description:
      'Церемониальная матча, 2 г на порцию, взбиваем венчиком в воде 80 °C — без горечи. Молоко на выбор, по умолчанию овсяное.',
    composition: ['матча церемониальная 2 г', 'вода 60 мл', 'молоко 180 мл'],
    allergens: ['молоко', 'овёс'],
    weight: '240 мл',
    price: 340,
    image: null,
    isHit: false,
    isSeasonal: false,
    calories: 156,
    protein: 5,
    fat: 6,
    carbs: 19,
    sort: 130,
    available: true,
  },
  {
    id: 'seed-11',
    slug: 'medovik',
    title: 'Медовик на сметане',
    category: 'dessert',
    description:
      'Восемь коржей, каждый печётся отдельно 4 минуты при 180 °C. Крем — сметана 25% с мёдом из Башкирии. Собираем за сутки, чтобы коржи пропитались.',
    composition: ['мука', 'мёд', 'сметана 25%', 'яйцо', 'сливочное масло'],
    allergens: ['глютен', 'молоко', 'яйцо'],
    weight: '150 г',
    price: 380,
    image: null,
    isHit: false,
    isSeasonal: false,
    calories: 486,
    protein: 7,
    fat: 26,
    carbs: 55,
    sort: 140,
    available: true,
  },
  {
    id: 'seed-12',
    slug: 'tart-s-grushami',
    title: 'Тарт с грушами и розмарином',
    category: 'dessert',
    description:
      'Песочная основа на холодном масле, крем-франжипан, груши конференц, томлённые в белом вине с розмарином. Подаём тёплым, с щепоткой соли.',
    composition: ['песочное тесто', 'миндальный крем', 'груша конференц', 'розмарин', 'белое вино'],
    allergens: ['глютен', 'молоко', 'яйцо', 'орехи', 'сульфиты'],
    weight: '130 г',
    price: 420,
    image: null,
    isHit: false,
    isSeasonal: true,
    calories: 398,
    protein: 6,
    fat: 23,
    carbs: 42,
    sort: 150,
    available: true,
  },
  {
    id: 'seed-13',
    slug: 'shokoladnyy-fondan',
    title: 'Шоколадный фондан',
    category: 'dessert',
    description:
      'Тёмный шоколад 70%, печём 9 минут при 200 °C — внутри жидкий центр. К нему шарик мороженого на сливках и солёная карамель.',
    composition: ['шоколад 70%', 'сливочное масло', 'яйцо', 'сахар', 'мороженое', 'солёная карамель'],
    allergens: ['молоко', 'яйцо', 'соя'],
    weight: '170 г',
    price: 450,
    image: null,
    isHit: false,
    isSeasonal: false,
    calories: 522,
    protein: 8,
    fat: 32,
    carbs: 49,
    sort: 160,
    available: true,
  },
  {
    id: 'seed-14',
    slug: 'krem-sup-iz-belykh-gribov',
    title: 'Крем-суп из белых грибов',
    category: 'seasonal',
    description:
      'Грибной бульон варим шесть часов, затем пробиваем с картофелем и сливками. Сверху — масло с трюфельной пастой и хрустящий лук.',
    composition: ['белые грибы', 'картофель', 'сливки 22%', 'трюфельное масло', 'жареный лук'],
    allergens: ['молоко'],
    weight: '300 мл',
    price: 490,
    image: null,
    isHit: false,
    isSeasonal: true,
    calories: 312,
    protein: 8,
    fat: 24,
    carbs: 18,
    sort: 45,
    available: true,
  },
];

export const eventSeed: EventItem[] = [
  {
    id: 'ev-1',
    slug: 'zavtrak-s-fermerom',
    title: 'Завтрак с фермером',
    subtitle: 'Костромская область, сыроварня «Луговое»',
    description:
      'Раз в месяц привозим сыровара из Костромской области. Он рассказывает, как получается творог из ряженки, а мы готовим завтрак из его сыров. Начало в 10:00, мест — двенадцать.',
    startsAt: '2026-12-19T10:00:00+03:00',
    endsAt: '2026-12-19T12:30:00+03:00',
    price: 1900,
    seats: 12,
    image: null,
    bookingUrl: null,
  },
  {
    id: 'ev-2',
    slug: 'kofeynyy-razbor-etiopia',
    title: 'Кофейный разбор: Эфиопия',
    subtitle: 'Дегустация шести лотов',
    description:
      'Разбираем, чем промытая обработка отличается от натуральной на одном регионе. Шесть чашек по 60 мл, без сахара и молока. Ведущий — наш обжарщик Артём.',
    startsAt: '2026-12-26T19:00:00+03:00',
    endsAt: '2026-12-26T21:00:00+03:00',
    price: 2500,
    seats: 10,
    image: null,
    bookingUrl: null,
  },
  {
    id: 'ev-3',
    slug: 'pechenie-dlya-detey',
    title: 'Печём медовик вместе',
    subtitle: 'Утренний мастер-класс для детей от 6 лет',
    description:
      'Восемь коржей, скалка, немного муки на полу. Дети соберут свой медовик и заберут домой, пока взрослые пьют кофе. Продолжительность — час.',
    startsAt: '2026-12-21T11:00:00+03:00',
    endsAt: '2026-12-21T12:00:00+03:00',
    price: 1200,
    seats: 8,
    image: null,
    bookingUrl: null,
  },
  {
    id: 'ev-4',
    slug: 'uzhin-s-vinodelom',
    title: 'Ужин с виноделом',
    subtitle: 'Краснодарский край, небольшая винодельня',
    description:
      'Пять подач, пять бокалов. Винодел объясняет, почему в этом году совиньон получился с дымком. Начало в 19:30, места строго по брони и предоплате.',
    startsAt: '2026-11-14T19:30:00+03:00',
    endsAt: '2026-11-14T22:30:00+03:00',
    price: 4500,
    seats: 14,
    image: null,
    bookingUrl: null,
  },
];

export const reviewSeed: Review[] = [
  {
    id: 'rev-1',
    author: 'Марина',
    text:
      'Пришла за фильтром, осталась на гречку с грибами. Порция честная, грибы не резиновые — видно, что свежие. Понравилось, что не пытаются налить в уши про «авторскую концепцию».',
    rating: 5,
    visitDate: '2026-11-28',
    createdAt: '2026-11-28T09:12:00Z',
  },
  {
    id: 'rev-2',
    author: 'Дмитрий',
    text:
      'Забронировал стол на восемь человек на пятницу. Подтвердили в течение десяти минут, меню прислали заранее. Сырники из ряженки — отдельная причина вернуться.',
    rating: 5,
    visitDate: '2026-11-20',
    createdAt: '2026-11-20T18:40:00Z',
  },
  {
    id: 'rev-3',
    author: 'Ольга',
    text:
      'Были на кофейном разборе. Ведущий не давил авторитетом, спокойно объяснял разницу между обработками. Взяла пачку зерна домой, дома получилось почти так же.',
    rating: 5,
    visitDate: '2026-11-08',
    createdAt: '2026-11-08T21:05:00Z',
  },
  {
    id: 'rev-4',
    author: 'Антон',
    text:
      'Заходил утром с ноутбуком. Розеток хватает, музыка не мешает, капучино стабильный. Единственное — к обеду мест почти нет, лучше бронировать.',
    rating: 4,
    visitDate: '2026-10-30',
    createdAt: '2026-10-30T12:22:00Z',
  },
];

/** Концепция: асимметричный журнальный блок «О нас» (см. about.astro, index.astro). */
export const concepts = [
  {
    lead: 'Мы не открывали ресторан «с концепцией».',
    body:
      'Сначала была кофейня на двенадцать мест и одна полка с хлебом. Потом появилась кухня, потом — поставщики, которых мы знаем по именам. Сейчас у нас сорок мест, две обжарки в неделю и меню, которое меняется, когда меняется сезон, а не когда просит маркетинг.',
    footnote:
      'Крупу, молоко и овощи возим из Тульской, Костромской и Астраханской областей. Зерно обжариваем сами — по средам и субботам.',
  },
] as const;
