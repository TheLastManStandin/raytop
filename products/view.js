import { renderSiteHelp } from '../blocks/help.js';
import { renderTopic } from '../blocks/topic.js';
import { renderShared } from './shared.js';
import { characteristics, complexProduct, examples, factors, hero, materials, process, productCards, purposeLinks, request, section, estimateHref } from './parts.js';

const rootGroups = [
  { id: 'signs', title: 'Вывески', subtitle: 'Для фасада, входной группы и крыши', children: [4, 39, 48, 60, 67, 69, 82] },
  { id: 'lighting', title: 'Свет и интерьер', subtitle: 'Для торгового зала, офиса и общественных пространств', children: [58, 89, 90, 84, 91, 92] },
];

function rootCategories(product) {
  return rootGroups.map(group => {
    const items = group.children.map(id => product.children.find(child => child.id === id)).filter(Boolean);
    return section(group.id, group.title, productCards(items), '', group.subtitle);
  }).join('');
}

function branches(product) {
  const signs = product.id === 4;
  const constructions = signs ? product.children.slice(0, 10) : product.children;
  return section('constructions', signs ? 'Виды вывесок' : 'Виды конструкций', productCards(constructions, { parent: product, calculate: true }), '', 'Изготавливаем по вашим размерам. Выберите конструкцию для расчёта.') +
    (signs ? purposeLinks(product.children.slice(10)) : '');
}

function related(product) {
  const siblings = product.ancestors.at(-1)?.children ?? [];
  const all = siblings.filter(item => item.id !== product.id);
  const relevant = product.id === 6 ? [7, 10, 12, 13].map(id => all.find(item => item.id === id)).filter(Boolean) : all.slice(0, 4);
  if (!relevant.length) return '';
  return section('related', 'Похожие конструкции', productCards(relevant));
}

function showCases(product) {
  if (product.cases.length) return renderShared('portfolio', product);
  return examples(product) || renderShared('portfolio', { ...product, otherProjects: true });
}

function topic(product) {
  return renderTopic(product.topic, { wrap: true });
}

function help(product) {
  return renderSiteHelp({ id: 'catalog', wrap: true, estimateHref: estimateHref(product) });
}

const shared = id => product => renderShared(id, product);
const customWork = [factors, () => process(), showCases, shared('reviews'), topic];
const templates = {
  root: [
    rootCategories, product => complexProduct(product.children.find(item => item.id === 66)),
    shared('price'), shared('industries'), showCases, shared('reviews'), topic,
    shared('faq'), shared('articles'), help,
  ],
  branch: [
    branches, () => process('Этапы производства'), materials, showCases,
    shared('reviews'), shared('price'), topic, shared('faq'), help,
  ],
  standalone: [
    product => characteristics(product, 'Характеристики и материалы'),
    ...customWork, shared('faq'), request, help,
  ],
  detail: [characteristics, ...customWork, shared('faq'), related, request, help],
  material: [
    product => characteristics(product, 'Характеристики материала'),
    ...customWork, request, help,
  ],
};

export function renderProduct(product) {
  const template = product.level === 1 ? 'root'
    : product.level === 2 ? product.children.length ? 'branch' : 'standalone'
    : product.level === 3 ? 'detail' : 'material';
  return hero(product, template) + templates[template].map(render => render(product)).join('');
}
