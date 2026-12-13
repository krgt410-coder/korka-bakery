/**
 * Локальный контент-фолбэк.
 * Используется, пока PocketBase пуст или недоступен, и как seed-данные
 * для pocketbase/seed.mjs (см. также pocketbase/pb_schema.json).
 * Тексты предметные: состав, вес, температура, поставщик — без штампов.
 * Даты афиши считаются от текущего дня, чтобы демо не «старело».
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

/** Локальная дата в формате PocketBase: 2026-12-20T12:00:00+03:00 */
function localIso(daysAhead: number, hour: number, minute = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, minute, 0, 0);
  const pad = (value: number) => String(value).padStart(2, '0');
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const hours = pad(Math.floor(Math.abs(offset) / 60));
  const minutes = pad(Math.abs(offset) % 60);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:00${sign}${hours}:${minutes}`;
}

/** Дата визита в прошлом (для отзывов). */
function pastDate(daysAgo: number): string {
  return localIso(-daysAgo, 12).slice(0, 10);
}

export const menuSeed: MenuItem[] = [
  {
    id: 'seed-1',
    slug: 'hleb-na-zakvaske',
    title: 'Хлеб на закваске с маслом и солью',
    category: 'main',
    description:
      'Пшенично-ржаной на опаре, 78% влажности. Печём подовым способом при 250 °C и остужаем на решётке не меньше часа — поэтому корка звенит, а мякиш не липнет к ножу. К половине буханки даём масло 82% и крымскую соль.',
    composition: [
      'мука пшеничная цельнозерновая',
      'мука ржаная обдирная',
      'пшеничная закваска',
      'вода',
      'соль',
      'сливочное масло 82%',
    ],
    allergens: ['глютен', 'молоко'],
    weight: '180 г',
    price: 280,
    image: null,
    isHit: false,
    isSeasonal: false,
    calories: 268,
    protein: 9,
    fat: 6,
    carbs: 44,
    sort: 10,
    available: true,
  },
  {
    id: 'seed-2',
    slug: 'tartin-s-pastramoy',
    title: 'Тартин с пастрами из индейки',
    category: 'main',
    description:
      'Филе индейки солим три дня, коптим на буковой щепе и томим при 68 °C шесть часов. На тёплом ломте закваски — горчичный майонез, солёный огурец и укроп. Собираем перед подачей, чтобы хлеб не успел размокнуть.',
    composition: [
      'хлеб на закваске',
      'пастрами из индейки',
      'горчичный майонез',
      'солёный огурец',
      'укроп',
      'красный лук',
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
    sort: 20,
    available: true,
  },
  {
    id: 'seed-3',
    slug: 'grechka-s-gribami',
    title: 'Гречка с белыми грибами и луковым мармеладом',
    category: 'main',
    description:
      'Крупу из Тульской области варим на грибном бульоне 18 минут — до состояния, когда зерно ещё держит зуб. Грибы обжариваем на топлёном масле до корочки, лук томим четыре часа с тимьяном и яблочным уксусом.',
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
    sort: 30,
    available: true,
  },
  {
    id: 'seed-4',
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
    sort: 40,
    available: true,
  },
  {
    id: 'seed-5',
    slug: 'tykvennyy-sup-s-kopchenym-maslom',
    title: 'Тыквенный суп с копчёным маслом',
    category: 'seasonal',
    description:
      'Мускатную тыкву из Астраханской области запекаем целиком при 200 °C полтора часа. В тарелку — ложка копчёного сливочного масла и семечки, обжаренные с паприкой. Без сливок, чтобы тыква осталась тыквой.',
    composition: [
      'тыква мускатная, Астраханская область',
      'овощной бульон',
      'копчёное сливочное масло',
      'тыквенные семечки',
      'паприка',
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
    sort: 50,
    available: true,
  },
  {
    id: 'seed-6',
    slug: 'salat-s-pechenoy-svekly',
    title: 'Салат с печёной свёклой и козьим сыром',
    category: 'seasonal',
    description:
      'Свёклу запекаем в соли два часа — она получается плотной и сладкой, без землистого привкуса. Козий сыр из Подмосковья, грецкий орех, руккола и заправка на медовом уксусе.',
    composition: [
      'свёкла, запечённая в соли',
      'козий сыр',
      'грецкий орех',
      'руккола',
      'медовый уксус',
      'оливковое масло',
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
    sort: 60,
    available: true,
  },
  {
    id: 'seed-7',
    slug: 'kasha-iz-polby-s-ayvoy',
    title: 'Полба с запечённой айвой',
    category: 'seasonal',
    description:
      'Полбу томим в молоке сорок минут, пока зерно не станет мягким, но не разварится. Айву запекаем с мёдом и кардамоном до тёмного янтарного цвета. Сверху — миндальные лепестки и немного соли.',
    composition: [
      'полба, Тульская область',
      'молоко 3,2%',
      'айва',
      'мёд',
      'кардамон',
      'миндальные лепестки',
    ],
    allergens: ['молоко', 'глютен', 'орехи'],
    weight: '280 г',
    price: 390,
    image: null,
    isHit: false,
    isSeasonal: true,
    calories: 334,
    protein: 11,
    fat: 9,
    carbs: 56,
    sort: 70,
    available: true,
  },
  {
    id: 'seed-8',
    slug: 'flat-white',
    title: 'Флэт уайт',
    category: 'coffee',
    description:
      'Эспрессо 36 г на зерне из Эфиопии, обжарка под эспрессо — обычно 10–14 дней после даты обжарки. Молоко 3,2%, взбиваем до 55 °C, чтобы лактоза осталась сладкой. В чашке 200 мл.',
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
    id: 'seed-9',
    slug: 'filtrovyy-kofe-v60',
    title: 'Фильтровый кофе V60',
    category: 'coffee',
    description:
      'Каждый день разный лот. Пятнадцать граммов на 250 мл, вода 93 °C, пролив около 2:45. Если лот новый — предупредим, что во вкусе: сегодня это красная смородина и чёрный чай.',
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
    id: 'seed-10',
    slug: 'kapuchino',
    title: 'Капучино',
    category: 'coffee',
    description:
      'Классическая пропорция: эспрессо 30 г, молоко 120 мл, плотная пена около сантиметра. По просьбе делаем на овсяном или миндальном молоке — оно у нас всегда открыто.',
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
    id: 'seed-11',
    slug: 'medovik',
    title: 'Медовик на сметане',
    category: 'dessert',
    description:
      'Восемь коржей, каждый печётся отдельно четыре минуты при 180 °C. Крем — сметана 25% с мёдом из Башкирии. Собираем за сутки, чтобы коржи пропитались, и режем только на следующий день.',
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
    sort: 130,
    available: true,
  },
  {
    id: 'seed-12',
    slug: 'shokoladnyy-fondan',
    title: 'Шоколадный фондан',
    category: 'dessert',
    description:
      'Тёмный шоколад 70%, печём девять минут при 200 °C — внутри остаётся жидкий центр. К нему шарик мороженого на сливках и солёная карамель. Готовим только под заказ, ждать около десяти минут.',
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
    sort: 140,
    available: true,
  },
];

export const eventSeed: EventItem[] = [
  {
    id: 'ev-1',
    slug: 'voskresnyy-kapping-zerna',
    title: 'Воскресный каппинг зерна',
    subtitle: 'Пять лотов, слепая дегустация',
    description:
      'Собираемся за общим столом и пробуем пять лотов недели — от промытой Эфиопии до натуральной Бразилии. Наливаем по 60 мл, без молока и сахара. Записывайтесь, если готовы спорить о кислотности и не боитесь ошибиться в регионе.',
    startsAt: localIso(7, 12),
    endsAt: localIso(7, 14),
    price: 1500,
    seats: 10,
    image: null,
    bookingUrl: null,
  },
  {
    id: 'ev-2',
    slug: 'master-klass-po-tartinu',
    title: 'Мастер-класс по тартину на закваске',
    subtitle: 'Печём, мажем, едим',
    description:
      'Замешиваем опару, формуем буханку и учимся резать её так, чтобы не сминать мякиш. Каждый уходит со своей буханкой и банкой закваски с именем на крышке. Фартуки, мука и терпение — наши.',
    startsAt: localIso(14, 11),
    endsAt: localIso(14, 14),
    price: 2400,
    seats: 8,
    image: null,
    bookingUrl: null,
  },
  {
    id: 'ev-3',
    slug: 'vecherniy-vinil-i-sidr',
    title: 'Вечерний винил и сидр',
    subtitle: 'Пластинки, сидр, горячий хлеб',
    description:
      'Раз в две недели ставим вертушку у окна и достаём сидр из холодильника. Приносите свои пластинки — очередь на проигрыватель общая. Хлеб выходит из печи в восемь вечера, пока тёплый, нарезаем прямо на доске.',
    startsAt: localIso(21, 19, 30),
    endsAt: localIso(21, 22),
    price: 900,
    seats: 20,
    image: null,
    bookingUrl: null,
  },
  {
    id: 'ev-4',
    slug: 'vecher-s-vinodelom',
    title: 'Вечер с виноделом',
    subtitle: 'Краснодарский край, небольшая винодельня',
    description:
      'Пять подач, пять бокалов. Винодел объясняет, почему в этом году совиньон получился с дымком. Начало в 19:30, места строго по брони.',
    startsAt: localIso(-16, 19, 30),
    endsAt: localIso(-16, 22),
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
      'Беру хлеб по дороге на работу почти каждый день. Корка хрустит так, что слышно на весь офис, а мякиш плотный, не крошится. Однажды не было буханок в семь утра — сказали прийти к восьми, и правда вынесли горячую.',
    rating: 5,
    visitDate: pastDate(4),
    createdAt: `${pastDate(4)}T09:12:00Z`,
  },
  {
    id: 'rev-2',
    author: 'Дмитрий',
    text:
      'Забронировал стол на восемь человек на пятницу. Подтвердили в течение десяти минут, меню прислали заранее, попросили не опаздывать больше чем на полчаса — нормально, по-человечески. Сырники из ряженки — отдельная причина вернуться.',
    rating: 5,
    visitDate: pastDate(11),
    createdAt: `${pastDate(11)}T18:40:00Z`,
  },
  {
    id: 'rev-3',
    author: 'Ольга',
    text:
      'Была на каппинге. Ведущий не давил авторитетом, спокойно объяснил разницу между обработками на одном регионе. Взяла пачку зерна домой, дома получилось почти так же — он заранее предупредил про помол.',
    rating: 5,
    visitDate: pastDate(23),
    createdAt: `${pastDate(23)}T21:05:00Z`,
  },
  {
    id: 'rev-4',
    author: 'Антон',
    text:
      'Заходил утром с ноутбуком. Розеток хватает, музыка не мешает, капучино стабильный от раза к разу. Минус один: к полудню свободных столов почти нет, лучше бронировать заранее.',
    rating: 4,
    visitDate: pastDate(30),
    createdAt: `${pastDate(30)}T12:22:00Z`,
  },
  {
    id: 'rev-5',
    author: 'Полина',
    text:
      'Пришла за тартином с пастрами, осталась на вечерний винил. Сидр сухой, хлеб принесли горячим, пластинки выбирали вместе с соседним столом. Такого вечера в центре я давно не встречала.',
    rating: 5,
    visitDate: pastDate(38),
    createdAt: `${pastDate(38)}T20:15:00Z`,
  },
];

/** Концепция: асимметричный журнальный блок «О нас» (см. about.astro, index.astro). */
export const concepts = [
  {
    lead: 'Началось с одной буханки в съёмной квартире.',
    body:
      'В 2019-м мы пекли хлеб дома и развозили его по соседям на велосипеде — шесть буханок, потом двенадцать. Сейчас у нас подовая печь на 60 буханок в день, свой обжарщик и сорок мест в зале Артплея. Меню меняется тогда, когда меняется мука на мельнице, а не когда просит маркетинг.',
    footnote:
      'Мука — с одной мельницы в Тульской области, молоко и творог — из Костромской, овощи — из Астраханской. Зерно обжариваем сами, по средам и субботам, в зале пахнет хлебом с семи утра.',
  },
] as const;
