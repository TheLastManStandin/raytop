import { homeTopic } from './home-topic.js';
import { industries } from './industries.js';
import { productLinks } from './product-links.js';
import { productCovers } from './product-covers.js';
import { articles } from './articles.js';
import { clients, companyStats, foundingYear, guarantees } from './company.js';
import { contacts } from './contact.js';
import { faq } from './faq.js';
import { homeLayout } from './home-layout.js';
import { partnerReward } from './partnership.js';
import { portfolioItems } from './portfolio.js';
import { reviews } from './reviews.js';
import { services } from './services.js';
import { team } from './team.js';

function photoLayers(name) {
  return {
    body: `light/${name}-off.webp`,
    surface: `light/${name}-surface.webp`,
    neutral: `light/${name}-neutral.webp`,
  };
}

const content = {
  hero: {
    title: 'Производство световых конструкций полного цикла',
    lines: [
      'Вывески, лайтбоксы, световые потолки, сложные конструкции, арт-объекты, медиафасады.',
      'Собственное производство в Москве. От дизайна до монтажа – под ключ',
    ],
    prompt: ['Нужен проект, которого нет у других?', 'Мы берём задачи, где стандартные подрядчики разводят руками'],
    catalog: productLinks.get(3).url,
    calculation: 'price',
    backgroundVideo: { file: 'backgroundvideo2.mp4', poster: 'backgroundvideo2-poster.webp' },
  },
  guarantees,
  products: {
    title: 'Продукция на заказ',
    items: [
      [4, 'Обозначают вход. Дизайн передаёт характер бренда и учитывает архитектуру здания.'],
      [90, 'Дают ровный свет и становятся частью архитектуры интерьера.'],
      [39, 'Короба с равномерно подсвеченным изображением или надписью.'],
      [48, 'Объёмные надписи и логотипы с подсветкой для фасадов и интерьеров.'],
      [82, 'Двусторонние вывески, заметные при движении вдоль фасада.'],
      [66, 'Световые инсталляции и декоративные конструкции под идею проекта.'],
      [92, 'Акцентный свет, который подчёркивает контуры фасада и детали интерьера.'],
    ].map(([id, text]) => ({ ...productLinks.get(id), ...productCovers[id], text })),
  },
  services: {
    title: 'Услуги',
    items: services,
  },
  price: {},
  process: {
    variant: 'process', title: 'Прозрачный процесс работы и сроки',
    items: [
      {
        title: 'Заявка и бесплатный замер',
        paragraphs: [
          'Менеджер связывается в течение 15 минут. Узнаём цели, бюджет и сроки. Подбираем 2–3 решения под вашу задачу.',
          'Инженер выезжает на замер, фотографирует фасад или помещение, анализирует освещённость и архитектурную среду.',
        ], image: 'process-measure.webp', note: 'Вывеска вписывается в пространство и проходит согласование с первого раза.'
      },
      { title: '3D-проект и фиксация сметы', paragraphs: ['Делаем визуализацию на вашем фасаде. Согласовываем конструкцию, материалы, цену и сроки.'] },
      { title: 'Производство и проверка', paragraphs: ['Изготавливаем конструкцию, проверяем подсветку и качество перед отправкой.'] },
      { title: 'Монтаж под ключ и гарантия', paragraphs: ['Доставляем и монтируем конструкцию. Передаём документы и остаёмся на связи на время гарантии.'] },
    ],
  },
  'photo-strip': {
    items: [
      'photo-strip/savoy.webp',
      'photo-strip/metro.webp',
      'photo-strip/found.webp',
      'photo-strip/lime.webp',
      'photo-strip/elma.webp',
      'photo-strip/lepim-i-varim.webp',
      'photo-strip/office-lights.webp',
      'photo-strip/illuminated-ceiling.webp',
    ],
  },
  industries,
  portfolio: {
    title: 'Портфолио',
    items: portfolioItems,
  },
  geography: {
    label: 'География проектов',
    title: 'Найдите на карте знакомые заведения в вашем районе, чтобы лично оценить яркость подсветки и качество сборки',
  },
  reviews,
  light: {
    title: 'Интерактивный конфигуратор света',
    image: 'light-lobby.webp',
    signText: 'RAYTOP',
    types: [
      { id: 'sign', label: 'Вывеска', layers: photoLayers('sign') },
      { id: 'ceiling', label: 'Потолок', layers: photoLayers('ceiling') },
      { id: 'box', label: 'Световой короб', layers: photoLayers('box') },
      { id: 'contour', label: 'Контурная подсветка', layers: photoLayers('contour'), photoTemperature: 3000 },
    ],
    defaults: { type: 'ceiling', temperature: 4500, brightness: 83, hue: 180 },
  },
  energy: {
    title: 'Калькулятор энергосбережения', message: 'Расчёт появится в следующей версии.', dark: true,
  },
  quiz: { title: 'Квиз', message: 'Квиз появится в следующей версии.', dark: true },
  clients,
  about: {
    label: 'О компании',
    title: 'RAYTOP — производственная компания полного цикла',
    introduction: `С ${foundingYear} года мы выросли из мастерской вывесок в технологичное производство полного цикла.`,
    description: 'Сегодня RayTop проектирует и производит световые потолки, арт-объекты, медиафасады и сложные рекламные конструкции.',
    media: { file: 'home-about.webp', alt: 'Мастер Raytop собирает объёмную букву за рабочим столом', position: '50% 0%' },
    stats: companyStats,
    statement: 'Мы работаем с архитекторами, девелоперами и коммерческими сетями. Не просто изготавливаем конструкции по чертежам, а погружаемся в контекст:',
    detail: 'оцениваем угол обзора, пешеходный трафик, требования Москомархитектуры и освещённость здания',
    note: 'Вы получаете одного ответственного подрядчика: от первого эскиза и чертежей до сдачи объекта под ключ.',
  },
  team,
  partners: {
    title: 'Партнёрство',
    text: 'Подключаемся на этапе идеи и помогаем воплотить ваш замысел в свете с учётом архитектуры, задач бизнеса и бюджета.',
    muted: 'Среди наших работ — лайтбоксы для Единого ситуационного центра стройкомплекса Москвы, светильники для КДЦ РУДН, световые потолки для AVGVST и частных интерьеров.',
    cards: [
      { title: `До ${partnerReward}% партнёрам`, text: 'Размер агентского вознаграждения обсуждаем по проекту.', variant: 'gradient' },
      { title: 'От эскиза к монтажу', text: 'Подбираем материалы и подсветку, готовим образцы и продумываем крепления.', variant: 'dark', image: 'partner.webp' },
      { title: 'Приоритет в производстве', text: 'Учитываем партнёрский статус при планировании загрузки цеха.', tag: 'Условия' },
      { title: 'Работаем через вас', text: 'Сохраняем ваше авторство и конфиден\u00adциальность при работе с заказчиком.', image: 'home-partners.webp', alt: 'Зеркальные объёмные буквы на верстаке' },
    ],
    prompt: 'Получите расчёт агентского вознаграждения и условия работы',
  },
  articles: {
    title: 'Экспертные статьи',
    items: articles,
  },
  'seo-text': homeTopic,
  faq,
  contacts,
};

export const blocks = homeLayout.map(section => ({ ...section, data: content[section.id] }));
