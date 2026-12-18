import { contactFields, demoForm, mountDemoForm } from '../blocks/forms.js';
import { mountSiteHelp, renderSiteHelp } from '../blocks/help.js';
import { mountPageShell, scrollToFragment } from '../blocks/page-shell.js';
import { mountSections } from '../blocks/sections.js';
import { escape as e, icon, link, picture } from '../blocks/shared.js';
import { companyPages } from '../data/company-pages.js';

const title = text => `<h2 class="company-section-title">${e(text)}</h2>`;
const formUrl = 'cooperation/#partner-form';
const contactUrl = 'about/#contacts';

function renderCooperationHero({ data }) {
  return `<div class="wrap cooperation-hero">
    <div>
      <h1 class="display-title">${e(data.title)}</h1>
      <p class="company-intro">${e(data.intro)}</p>
      ${link('Стать партнёром', formUrl, 'yellow')}
    </div>
    <figure class="company-photo">
      ${picture(data.image, data.alt, '', true)}
      <figcaption class="chip">FOUND</figcaption>
    </figure>
  </div>`;
}

function renderCooperationConditions({ data }) {
  return `<div class="wrap">
    ${title(data.title)}
    <div class="cooperation-conditions">
      <div class="company-card-grid">
        ${data.items.map(([heading, text]) => `<article class="company-info-card"><h3>${e(heading)}</h3><p>${e(text)}</p></article>`).join('')}
      </div>
      <figure class="company-photo">
        ${picture(data.image, data.alt)}
        ${link('Узнать подробности', formUrl, 'white')}
      </figure>
    </div>
  </div>`;
}

function renderCooperationProcess({ data }) {
  return `<div class="wrap">
    ${title(data.title)}
    <ol class="cooperation-steps">
      ${data.items.map(([heading, text], index) => `<li>
        <span aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
        <div><h3>${e(heading)}</h3><p>${e(text)}</p></div>
      </li>`).join('')}
    </ol>
  </div>`;
}

function renderCooperationForm({ data }) {
  const [name, phone] = contactFields('Ваше имя');
  return `<div class="wrap cooperation-form-wrap">
    <div class="cooperation-form-copy">
      ${title(data.title)}
      <p>${e(data.intro)}</p>
      ${picture(data.image, 'Обсуждение проекта')}
    </div>
    ${demoForm({
      kind: 'partnership',
      button: 'Получить условия сотрудничества',
      success: 'Заявка на партнёрство принята в демонстрационном режиме. Данные не отправляются.',
      fields: [
        { name: 'activity', label: 'Сфера деятельности', type: 'select', placeholder: 'Сфера деятельности',
          options: ['Архитектор', 'Дизайнер', 'Рекламное агентство', 'Другое'], required: true,
          hint: 'Архитектор, дизайнер, рекламное агентство или другое' },
        { ...name, label: 'Ваше имя' },
        { ...phone, placeholder: 'Телефон' },
        { name: 'company', label: 'Компания', placeholder: 'Компания', autocomplete: 'organization' },
        { name: 'channel', label: 'Как с вами связаться?', type: 'radio',
          options: ['Телефон', 'Telegram', 'MAX'], value: 'Телефон' },
      ],
    })}
  </div>`;
}

function renderCompanyIntro({ data }) {
  return `<div class="wrap">
    <div class="company-intro-top">
      <h1 class="display-title">${e(data.title)}</h1>
      <p class="company-intro">${e(data.intro)}</p>
    </div>
    <div class="company-actions">
      ${link('Связаться с нами', contactUrl, 'yellow')}
      ${link('Смотреть проекты', 'portfolio/', 'black', false)}
    </div>
    <ul class="company-assurances">
      ${data.assurances.map(text => `<li><span aria-hidden="true">✓</span>${e(text)}</li>`).join('')}
    </ul>
    <figure class="company-cover">
      ${data.photos.map(photo => picture(photo.file, photo.alt, '', true)).join('')}
      <figcaption class="chip">Видео о производстве готовится</figcaption>
    </figure>
  </div>`;
}

function renderCompanyFacts({ data }) {
  return `<div class="wrap">
    <h2 class="visually-hidden">Цифры доверия</h2>
    <dl class="company-facts">
      ${data.cards.map(({ value, title }) => `<div><dt>${e(title)}</dt><dd>${e(value)}</dd></div>`).join('')}
    </dl>
  </div>`;
}

function renderCompanyHistory({ data }) {
  return `<div class="wrap company-history">
    ${title(data.title)}
    <ol>${data.items.map(({ year, title, text, url }) => `<li>
      <span class="company-history__year">${e(year)}</span>
      <div><h3>${url ? `<a href="${e(url)}">${e(title)}</a>` : e(title)}</h3><p>${e(text)}</p></div>
    </li>`).join('')}</ol>
  </div>`;
}

function renderCompanyPrinciples({ data }) {
  return `<div class="wrap">
    ${title(data.title)}
    <div class="company-card-grid company-principles">
      ${data.items.map(([heading, text]) => `<article class="company-info-card"><h3>${e(heading)}</h3><p>${e(text)}</p></article>`).join('')}
    </div>
  </div>`;
}

function renderCompanyProduction({ data }) {
  return `<div class="wrap">
    ${title(data.title)}
    <div class="company-production">
      ${picture(data.image, data.alt)}
      <div>
        <h3>Оборудование для подсветки</h3>
        <ul>${data.items.map(item => `<li>${e(item)}</li>`).join('')}</ul>
        <p>${e(data.text)}</p>
        ${link('Подробнее о производстве', './#about', 'yellow')}
      </div>
    </div>
  </div>`;
}

function renderCompanyDocuments({ data }) {
  return `<div class="wrap">
    ${title(data.title)}
    <div class="company-documents">
      ${data.items.map(({ title, url }) => `<article><h3>${e(title)}</h3>
        ${url ? `<a href="${e(url)}" download>Скачать${icon('download')}</a>` : '<p>Файл готовится</p>'}
      </article>`).join('')}
    </div>
  </div>`;
}

const registry = {
  'cooperation-hero': { render: renderCooperationHero },
  'cooperation-conditions': { render: renderCooperationConditions },
  'cooperation-process': { render: renderCooperationProcess },
  'cooperation-form': {
    render: renderCooperationForm,
    mount: (root, block) => mountDemoForm(root.querySelector('[data-demo-form]'), block.id),
  },
  'company-intro': { render: renderCompanyIntro },
  'company-facts': { render: renderCompanyFacts },
  'company-history': { render: renderCompanyHistory },
  'company-principles': { render: renderCompanyPrinciples },
  'company-production': { render: renderCompanyProduction },
  'company-documents': { render: renderCompanyDocuments },
  'site-help': {
    render: ({ id, data }) => renderSiteHelp({ id, ...data, wrap: true }),
    mount: mountSiteHelp,
  },
};

const slug = document.body.dataset.companyPage;
const page = companyPages[slug];
mountPageShell(slug === 'about' ? { aboutCurrent: 'page' } : { cooperationCurrent: 'page' });
const main = document.querySelector('#content');
main.innerHTML = `<nav class="wrap company-breadcrumb" aria-label="Хлебные крошки">
  <a href="./">Главная</a><span aria-hidden="true">/</span><span aria-current="page">${e(page.title)}</span>
</nav>`;
mountSections(main, page.sections, registry);
scrollToFragment();
