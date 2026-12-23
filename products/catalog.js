import { productLinks } from '../data/product-links.js';
import { subpages } from './structure.js';
import { signs } from './signs.js';
import { types } from './types.js';
import { images, photoAlts, variantPhotos as executions } from './images.js';
import { seoSigns } from './seo-signs.js';
import { seoTypes } from './seo-types.js';

const topics = { ...seoSigns, ...seoTypes };
const content = {
  3: {
    intro: 'Изготавливаем вывески, световые потолки и арт-объекты по вашему проекту. Поможем выбрать конструкцию и подготовим смету.',
  },
  ...signs, ...types,
};

// Связи с проектами задаются только там, где есть подходящая работа.
const cases = {
  3: ['tearsof', 'avgvst'],
  4: ['ordynka-theatre', 'tearsof'],
  5: ['ordynka-theatre', 'tearsof'],
  10: ['ordynka-theatre', 'tearsof'],
  14: ['school-21'],
  19: ['tearsof'],
  21: ['avgvst'],
  39: ['moscow-situation-center', 'tearsof'],
  40: ['moscow-situation-center', 'ordynka-theatre'],
  48: ['tearsof', 'school-21'],
  55: ['ordynka-theatre'],
  58: ['moscow-situation-center', 'avgvst'],
  59: ['moscow-situation-center'],
  60: ['tearsof', 'ordynka-theatre'],
  66: ['school-21', 'liga-stavok-portal'],
  84: ['ordynka-theatre', 'avgvst'],
  85: ['ordynka-theatre'],
  89: ['avgvst'],
  90: ['avgvst'],
  91: ['avgvst', 'liga-stavok-portal'],
  92: ['liga-stavok-portal'],
};

// Когда нет съёмки именно для этой отрасли, уточняем, что можно сравнить.
const photoNotes = {
  15: 'Примеры оформления студии детейлинга и фасада автомастерской.',
  17: 'Примеры отдельно стоящих пилонов для навигации на территории.',
  22: 'Примеры оформления входа и подсветки названия в торговом зале.',
  23: 'Примеры выносной вывески и световой арки с цветочной композицией.',
  24: 'Примеры оформления стойки и стены в салонах красоты.',
  25: 'Примеры вывесок для магазинов товаров для дома.',
  26: 'Примеры размещения часов работы и номера корпуса у входа.',
  27: 'Примеры размещения названия над входом в бутик.',
  30: 'Примеры оформления фасада магазина напитков и винотеки.',
  35: 'Примеры световой графики в интерьере и на фасаде.',
  37: 'Примеры фасадных вывесок из сферы автосервиса.',
  43: 'Пример формы светового короба в мастерской. Крепление на крышу подбираем под автомобиль.',
  86: 'На фото можно сравнить форму и размещение табличек. Материал выбираем по проекту.',
  87: 'Примеры навигации в здании. Для вашего проекта изготовим указатели из алюминия.',
};

export const byId = new Map();

function addPage({ id, title, url }, parent) {
  const ancestors = parent ? [...parent.ancestors, parent] : [];
  const gallery = images[id] ?? [];
  const variantPhotos = executions[id] ?? [];
  const alt = path => photoAlts[path] ?? '';
  const page = {
    id, title, url, ancestors, level: ancestors.length + 1,
    parentId: parent?.id ?? null, children: [],
    image: gallery[0], gallery, alts: gallery.map(alt),
    photoNote: photoNotes[id], topic: topics[id],
    variantPhotos, variantAlts: variantPhotos.map(alt),
    cases: cases[id] ?? [], ...content[id],
  };
  byId.set(id, page);
  parent?.children.push(page);
}

for (const link of productLinks.values()) addPage(link, byId.get(3));
for (const [id, parentId, slug, title] of subpages) {
  const parent = byId.get(parentId);
  addPage({ id, title, url: `${parent.url}${slug}/` }, parent);
}
export const products = [...byId.values()];
