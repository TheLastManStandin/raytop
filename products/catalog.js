import { productLinks } from '../data/product-links.js';
import { subpages } from './structure.js';
import { signs } from './signs.js';
import { types } from './types.js';
import { images, photoAlts, variantPhotos as executions } from './images.js';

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
  69: ['school-21', 'tearsof'],
  84: ['ordynka-theatre', 'avgvst'],
  85: ['ordynka-theatre'],
  89: ['avgvst'],
  90: ['avgvst'],
  91: ['avgvst', 'liga-stavok-portal'],
  92: ['liga-stavok-portal'],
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
