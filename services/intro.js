import { escape, icon, link, picture } from '../blocks/shared.js';

const darkHeroes = new Set(['3d-visualization', 'production', 'repair', 'electrical-design']);
const flatHeroes = new Set(['documentation', 'installation']);
const gridWorks = new Set(['design-project', 'documentation', 'repair']);

export function hero(service) {
  const theme = darkHeroes.has(service.slug) ? ' svc-hero--dark' : flatHeroes.has(service.slug) ? ' svc-hero--flat' : '';
  return `<section id="hero" class="svc-hero svc-hero--${service.slug}${theme}" aria-labelledby="svc-title">
    <div class="svc-hero__copy">
      <h1 id="svc-title">${escape(service.title)}</h1>
      <p>${escape(service.intro)}</p>
      <a href="contacts/" class="button button--yellow svc-hero__cta" data-dialog-open="estimate">Оставить заявку на расчёт стоимости ${icon('diagonal')}</a>
    </div>
    <div class="svc-hero__media">${picture(service.image, service.alt, 'svc-hero__image', true)}</div>
  </section>`;
}

export function works(service) {
  const modifier = gridWorks.has(service.slug) ? 'svc-works--grid' : 'svc-works--list';
  const flat = service.slug === 'documentation' ? ' svc-works--flat' : '';
  return `<section id="works" class="svc-works ${modifier}${flat}" aria-labelledby="svc-works-heading">
    <h2 id="svc-works-heading" class="svc-intro-heading">Что входит в услугу</h2>
    <ol class="svc-works__list">${service.works.map(([name, description], index) => `<li class="svc-works__item">
      <span class="svc-works__number" aria-hidden="true">${gridWorks.has(service.slug) ? '/ ' : ''}${String(index + 1).padStart(2, '0')}</span>
      <h3>${escape(name)}</h3><p>${escape(description)}</p>
    </li>`).join('')}</ol>
  </section>`;
}

export function steps(service) {
  const theme = darkHeroes.has(service.slug) ? ' svc-steps--light' : '';
  return `<section id="steps" class="svc-steps${theme}" aria-labelledby="svc-steps-heading">
    <h2 id="svc-steps-heading" class="svc-intro-heading">Этапы работы</h2>
    <ol class="svc-steps__list">${service.steps.map(([name, description], index) => `<li>
      <span class="svc-steps__number" aria-hidden="true">${index + 1}</span>
      <div><h3>${escape(name)}</h3><p>${escape(description)}</p></div>
    </li>`).join('')}</ol>
    <p class="svc-steps__note">${escape(service.note ?? 'Состав работ, стоимость и сроки фиксируем в договоре.')}</p>
  </section>`;
}

export function needs(service) {
  const highlight = darkHeroes.has(service.slug) ? ' svc-needs--accent' : '';
  return `<section id="needs" class="svc-needs${highlight}" aria-labelledby="svc-needs-heading">
    <h2 id="svc-needs-heading" class="svc-intro-heading">Что нужно от клиента</h2>
    <ul class="svc-needs__list">${service.needs.map(([name, description]) => `<li>
      <h3>${escape(name)}</h3><p>${escape(description)}</p>
      <a href="contacts/">Нужна помощь? ${icon('diagonal')}</a>
    </li>`).join('')}</ul>
  </section>`;
}

function priceTable(rows) {
  const request = '<span class="svc-prices__request">По запросу</span><span class="svc-prices__dash" aria-hidden="true">—</span>';
  return `<table class="svc-prices__table">
      <colgroup><col><col><col><col></colgroup>
      <thead><tr><th scope="col">Что делаем</th><th scope="col">Цена от</th><th scope="col">Срок</th><th scope="col">Что входит</th></tr></thead>
      <tbody>${rows.map(([name, description]) => `<tr><th scope="row">${escape(name)}</th><td>${request}</td><td>${request}</td><td>${escape(description)}</td></tr>`).join('')}</tbody>
    </table>
    <p class="svc-prices__note">Стоимость и срок уточним после знакомства с задачей.</p>`;
}

export function prices({ prices, catalogPricing }) {
  const content = catalogPricing
    ? `<div class="svc-prices__catalog">
        <p>${escape(catalogPricing.text)}</p>
        ${link(catalogPricing.label, catalogPricing.href, 'yellow')}
      </div>`
    : priceTable(prices);
  return `<section id="prices" class="svc-prices${catalogPricing ? ' svc-prices--catalog' : ''}" aria-labelledby="svc-prices-heading">
    <h2 id="svc-prices-heading" class="svc-intro-heading">Цены и сроки</h2>
    ${content}
  </section>`;
}
