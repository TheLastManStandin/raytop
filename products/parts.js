import { contactFields, demoForm, telegramNicknameField } from '../blocks/forms.js';
import { asset, escape, icon, picture as sharedPicture } from '../blocks/shared.js';
import { contact } from '../data/contact.js';
import { photoPositions } from './images.js';

const photosOf = product => product.gallery?.length ? product.gallery : [product.image].filter(Boolean);
const altOf = (product, index) => product.alts?.[index] ?? '';
const positionOf = file => photoPositions[file] ?? '50% 50%';

function picture(file, alt, className = '', eager = false) {
  return sharedPicture(file, alt, className, eager, photoPositions[file]);
}

export const productTitle = product => product.id === 6 ? `${product.title} на заказ` : product.title;
export const estimateHref = product => `${product.url}#${product.level === 1 || (product.level === 2 && product.children.length) ? 'price' : 'request'}`;

export function estimateLink(product, label = 'Рассчитать стоимость', attributes = '') {
  return `<a class="button button--yellow catalog-button" href="${escape(estimateHref(product))}"${attributes}>${escape(label)}</a>`;
}

export function section(id, title, body, className = '', subtitle = '') {
  return `<section class="catalog-section ${className}" id="${escape(id)}" aria-labelledby="${escape(id)}-title"><div class="wrap">
    <header class="catalog-heading"><h2 id="${escape(id)}-title">${escape(title)}</h2>${subtitle ? `<p>${escape(subtitle)}</p>` : ''}</header>
    ${body}
  </div></section>`;
}

export function hero(product, template) {
  const gallery = ['standalone', 'detail', 'material'].includes(template);
  const photos = photosOf(product);
  const showThumbs = gallery && photos.length > 1;
  const crumb = [...product.ancestors, product];
  return `<section class="catalog-opening catalog-opening--${template}" aria-labelledby="catalog-title"><div class="wrap">
    <nav class="catalog-breadcrumb" aria-label="Хлебные крошки"><ol><li><a href="./">Главная</a></li>
      ${crumb.map((item, index) => `<li>${index === crumb.length - 1 ? `<span aria-current="page">${escape(item.title)}</span>` : `<a href="${escape(item.url)}">${escape(item.title)}</a>`}</li>`).join('')}
    </ol></nav>
    <div class="catalog-hero">
      <div class="catalog-hero__copy">
        <h1 id="catalog-title">${escape(productTitle(product))}</h1>
        <div class="catalog-hero__info"><p>${escape(product.intro)}</p>${estimateLink(product)}</div>
      </div>
      <div class="catalog-gallery"${showThumbs ? ' data-catalog-gallery role="group" aria-label="Фотографии конструкции"' : ''}>
        ${picture(photos[0], altOf(product, 0), 'catalog-gallery__main', true)}
        ${showThumbs ? `<div class="catalog-gallery__thumbs" aria-label="Выбрать фотографию">${photos.map((file, index) => `<a href="${escape(asset(file))}" data-gallery-index="${index}" data-gallery-alt="${escape(altOf(product, index))}" data-gallery-position="${escape(positionOf(file))}" aria-label="Фото ${index + 1}${altOf(product, index) ? `: ${escape(altOf(product, index))}` : ''}"${index === 0 ? ' aria-current="true"' : ''}>${picture(file, '', '', true)}</a>`).join('')}</div>` : ''}
        ${product.photoNote ? `<p class="catalog-gallery__note">${escape(product.photoNote)}</p>` : ''}
      </div>
    </div>
  </div></section>`;
}

export function productCards(items, { parent, calculate = false } = {}) {
  return `<ul class="catalog-cards${calculate ? ' catalog-cards--calculate' : ''}">
    ${items.map(item => `<li class="catalog-card">
      <a class="catalog-card__link" href="${escape(item.url)}">
        ${picture(item.image, altOf(item, 0), 'catalog-card__photo')}
        <span class="catalog-card__title"><span>${escape(item.title)}</span>${icon('diagonal')}</span>
      </a>
      ${calculate ? `<p class="catalog-card__intro">${escape(item.intro)}</p>${estimateLink(parent, 'Рассчитать стоимость', ` data-price-choice="${escape(item.id)}" aria-label="Рассчитать стоимость: ${escape(item.title)}"`)}` : ''}
    </li>`).join('')}
  </ul>`;
}

export function complexProduct(product) {
  if (!product) return '';
  return section('complex', 'Сложные проекты', `<div class="catalog-complex">
    <div><h3><a href="${escape(product.url)}">${escape(product.title)} ${icon('diagonal')}</a></h3><p>${escape(product.intro)}</p>${estimateLink(product)}</div>
    <a class="catalog-complex__image" href="${escape(product.url)}" aria-label="${escape(product.title)}">${picture(product.image, altOf(product, 0))}</a>
  </div>`);
}

export function purposeLinks(items) {
  return section('purposes', 'Вывески по назначению', `<ul class="catalog-purposes">${items.map(item => `<li><a href="${escape(item.url)}">${escape(item.title)}</a></li>`).join('')}</ul>`);
}

export function characteristics(product, heading = 'Характеристики') {
  const materialParent = product.id === 87 ? product.ancestors.at(-1) : null;
  const materialChild = product.id === 86 ? product.children.find(child => child.id === 87) : null;
  const relatedMaterial = materialParent ? ['Посмотреть другие материалы', materialParent.url] : materialChild ? [materialChild.title, materialChild.url] : null;
  return `<section class="catalog-section" id="characteristics" aria-labelledby="characteristics-title"><div class="wrap catalog-characteristics">
    <header class="catalog-heading"><h2 id="characteristics-title">${escape(heading)}</h2></header>
    <div class="catalog-characteristics__content"><p class="catalog-description">${escape(product.description)}</p>
      <dl class="catalog-specs">${(product.specs ?? []).map(([name, value]) => `<div><dt>${escape(name)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
      ${relatedMaterial ? `<a class="catalog-text-link" href="${escape(relatedMaterial[1])}">${escape(relatedMaterial[0])} ${icon('diagonal')}</a>` : ''}
    </div>
  </div></section>`;
}

export function variantCards(product) {
  const variants = product.variants ?? [];
  if (!variants.length) return '';
  const material = product.id === 86 ? product.children.find(item => item.id === 87) : null;
  return section('variants', 'Варианты исполнения', `<ul class="catalog-cards catalog-cards--variants${product.variantPhotos?.some(Boolean) ? '' : ' catalog-cards--variants-text'}">${variants.map(([name, description], index) => {
    const child = material && /алюмини/i.test(name) ? material : null;
    const photo = product.variantPhotos?.[index];
    const href = child ? child.url : estimateHref(product);
    return `<li class="catalog-card catalog-variant">
      <a class="catalog-card__link" href="${escape(href)}"${child ? '' : ` data-variant-choice="${escape(name)}"`}>
        ${photo ? picture(photo, product.variantAlts?.[index] ?? '', 'catalog-card__photo') : ''}
        <span class="catalog-card__title"><span>${escape(name)}</span>${icon('diagonal')}</span>
      </a>
      <p class="catalog-card__intro">${escape(description)}</p>
    </li>`;
  }).join('')}</ul>`, '', 'Выберите вариант для расчёта');
}

export function examples(product) {
  const gallery = photosOf(product);
  const otherPhotos = gallery.slice(1).map((file, index) => ({ file, alt: altOf(product, index + 1) }));
  const variants = (product.variantPhotos ?? []).map((file, index) => ({ file, alt: product.variantAlts?.[index] ?? '' }));
  const photos = [...otherPhotos, ...variants].filter(({ file }, index, list) => file && file !== gallery[0] && list.findIndex(photo => photo.file === file) === index).slice(0, 2);
  if (!photos.length) return '';
  return section('examples', 'Примеры конструкций', `<ul class="catalog-cards catalog-cards--examples">${photos.map(({ file, alt }) => `<li>${picture(file, alt, 'catalog-card__photo')}${alt ? `<p>${escape(alt)}</p>` : ''}</li>`).join('')}</ul>
  <div class="catalog-examples__actions">${estimateLink(product, 'Заказать похожую')}<a class="catalog-text-link" href="portfolio/">Все проекты ${icon('diagonal')}</a></div>`);
}

function numberCards(items, className = '') {
  return `<ol class="catalog-number-cards ${className}">${items.map(([name, description], index) => `<li>
    <span class="catalog-number-cards__number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span><h3>${escape(name)}</h3>${description ? `<p>${escape(description)}</p>` : ''}
  </li>`).join('')}</ol>`;
}

const steps = [
  ['Задача', 'Обсудим идею, снимем размеры и проверим место установки.'],
  ['Макет и смета', 'Согласуем внешний вид, материалы и стоимость.'],
  ['Производство', 'Изготовим конструкцию и проверим её в цехе.'],
  ['Монтаж', 'Установим конструкцию и проверим её на месте.'],
];

export function process(title = 'Этапы работы') {
  return section('process', title, numberCards(steps, 'catalog-number-cards--process'));
}

export function materials(product) {
  if (product.id === 4) {
    return section('materials', 'Материалы', numberCards([
      ['Акрил', 'Для лицевых частей конструкций, которые пропускают свет.'],
      ['Алюминий', 'Для корпусов, бортов объёмных букв и табличек.'],
      ['Плёнка', 'Для цветной графики и надписей на поверхности.'],
    ]), '', product.description);
  }
  return characteristics(product, 'Характеристики и материалы');
}

export function factors(product) {
  const items = product.factors ?? [];
  return items.length ? section('cost-factors', 'От чего зависит стоимость', numberCards(items.map(factor => [factor, '']))) : '';
}

export function request(product) {
  const fields = [
    { name: 'variant', label: 'Конструкция и исполнение', type: 'select', options: [product.title, ...(product.variants ?? []).map(([name]) => name)] },
    { name: 'comment', label: 'Размеры и пожелания', type: 'textarea', placeholder: 'Опишите задачу или укажите размеры' },
    ...contactFields(),
    { name: 'channel', label: 'Как с вами связаться?', type: 'radio', value: 'Телефон', options: ['Телефон', 'Telegram', 'MAX'] },
    telegramNicknameField,
    { name: 'consent', label: 'Согласен на обработку персональных данных', type: 'checkbox', required: true },
  ];
  const photos = photosOf(product);
  const variantIndex = product.variantPhotos?.findIndex(file => file && file !== photos[0]) ?? -1;
  const illustration = photos.length > 1 ? photos.at(-1) : product.variantPhotos?.[variantIndex];
  const illustrationAlt = photos.length > 1 ? altOf(product, photos.length - 1) : product.variantAlts?.[variantIndex] ?? '';
  return `<section class="catalog-section" id="request" aria-labelledby="request-title"><div class="wrap"><div class="catalog-request">
    <div class="catalog-request__intro">
      <h2 id="request-title">Оставить заявку</h2><p>Пришлите размеры или опишите задачу. Уточним детали и подготовим смету.</p>
      ${illustration ? picture(illustration, illustrationAlt, 'catalog-request__image') : ''}
    </div>
    <div class="catalog-request__body">
      <div data-catalog-form hidden>${demoForm({ kind: 'product-request', fields, button: 'Отправить заявку', success: 'Демонстрационная заявка принята. Данные не отправлены.', arrow: false })}</div>
      <p data-catalog-form-fallback>Для расчёта свяжитесь с нами по телефону <a href="tel:${escape(contact.telephone)}">${escape(contact.phone)}</a> или <a href="${escape(contact.telegram)}">в Telegram</a>.</p>
    </div>
  </div></div></section>`;
}
