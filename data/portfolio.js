const summaries = [
  {
    id: 'ordynka-theatre',
    title: 'Комплексное оформление фасада для Театра на Малой Ордынке',
    place: 'Малая Ордынка, Москва',
    date: 'Ноябрь 2026',
    hero: { file: 'portfolio/ordynka-theatre.webp', alt: 'Фасад театра с новой вывеской и световым козырьком' },
    description: 'Обновили фасад театра. Оформили козырёк лайтбоксами с управляемой RGB-подсветкой, установили торцевую вывеску и навигационные маячки вдоль здания.',
    preview: {
      title: 'Оформление фасада Театра на Малой Ордынке',
      description: 'Обновили фасад театра. Установили козырёк с управляемой RGB-подсветкой, торцевую вывеску и световые указатели.',
    },
  },
  {
    id: 'moscow-situation-center',
    title: 'Подвесные лайтбоксы для Ситуационного центра Москвы',
    place: 'Москва, 2-я Брестская улица, 6',
    date: 'Август 2026',
    hero: { file: 'portfolio/moscow-situation-center.webp', alt: 'Овальный световой лайтбокс над залом Ситуационного центра Москвы' },
    description: 'Спроектировали, изготовили и смонтировали два масштабных подвесных лайтбокса для Единого ситуационного центра комплекса градостроительной политики и строительства города Москвы.',
    preview: {
      description: 'Изготовили и смонтировали два подвесных лайтбокса с равномерным светом и управлением по протоколу DALI.',
    },
  },
  {
    id: 'school-21',
    title: 'Передвижная инсталляция «Школа 21» для Сбера',
    place: 'Москва',
    date: 'Декабрь 2026',
    hero: { file: 'portfolio/school-21.webp', alt: 'Объёмная цифра 21 и надпись «Школа» на чёрной платформе с логотипом Сбера', portrait: true },
    description: 'Создали передвижную инсталляцию для «Школы 21» Сбера. Платформа на колёсах позволяет перемещать её между учебными и событийными площадками.',
    preview: {
      title: 'Инсталляция «Школа 21» для Сбера',
      description: 'Создали мобильный арт-объект с объёмной цифрой «21» на колёсной платформе для мероприятий школы.',
    },
  },
  {
    id: 'avgvst',
    title: 'Комплексное световое оформление салона AVGVST',
    place: 'Москва, Столешников переулок',
    date: 'Декабрь 2025',
    hero: { file: 'portfolio/avgvst.webp', alt: 'Световые ячейки в потолке торгового зала салона AVGVST' },
    description: 'Разработали пять световых систем для салона, от ячеистого потолка торгового зала до лайтбоксов в VIP-зоне и мастерской.',
  },
  {
    id: 'tearsof',
    title: 'Оформление кофейни-бутика TearsOF',
    place: 'Москва, Большая Никитская улица, 49',
    date: 'Июнь 2024',
    hero: { file: 'portfolio/tearsof.webp', alt: 'Торговый зал TearsOF со световыми коробами над витринами' },
    description: 'Создали световое оформление кофейни-бутика с медиа-лайтбоксом над баром и подсветкой в духе VHS-эстетики бренда.',
  },
  {
    id: 'liga-stavok-portal',
    title: 'Медиаэкран-«Портал» для «Лиги Ставок»',
    place: 'Москва, две локации',
    hero: { file: 'portfolio/liga-stavok-portal.webp', alt: 'Круглый уличный медиаэкран «Портал» с зелёной контурной подсветкой', portrait: true },
    description: 'Спроектировали и изготовили интерактивные «порталы» для «Лиги Ставок», объединившие две локации Москвы.',
    preview: {
      title: 'Медиаэкраны «Портал» для «Лиги Ставок»',
      description: 'Спроектировали и изготовили для «Лиги Ставок» интерактивные «порталы», объединившие две локации Москвы.',
    },
  },
];

export const projectSummaries = new Map(summaries.map(project => [project.id, project]));

export const projectUrl = id => `portfolio/${id}/`;

export const projectOrder = [
  'moscow-situation-center',
  'ordynka-theatre',
  'school-21',
  'avgvst',
  'liga-stavok-portal',
  'tearsof',
];

export const portfolioItems = projectOrder.map(id => {
  const { title, description, hero, preview } = projectSummaries.get(id);
  return {
    title: preview?.title ?? title,
    text: preview?.description ?? description,
    image: hero.file,
    url: projectUrl(id),
  };
});
