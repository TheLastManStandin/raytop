import { contact, contactRequisiteRows, contacts } from '../data/contact.js';
import { team } from '../data/team.js';
import { contactFields, demoForm, mountDemoForm } from '../blocks/forms.js';
import { mountPageShell, scrollToFragment } from '../blocks/page-shell.js';
import { mountSections } from '../blocks/sections.js';
import { escape as e, icon, link, picture } from '../blocks/shared.js';

function renderOptions({ data }) {
  return `<div class="wrap">
    <h1 class="display-title">Контакты</h1>
    <div class="contacts-page-grid">
      <article class="contacts-option contacts-option--call">
        <h2>Позвоните нам</h2>
        <span class="contacts-option__icon">${icon('phone')}</span>
        <a class="contacts-option__value" href="tel:${e(data.telephone)}">${e(data.phone)}</a>
        <p>${e(data.dailyHours)}</p>
        ${link('Заказать звонок', 'contacts/#callback', 'yellow')}
      </article>
      <article class="contacts-option contacts-option--write">
        <h2>Напишите нам</h2>
        <span class="contacts-option__icon">${icon('mail')}</span>
        <a class="contacts-option__value" href="mailto:${e(data.email)}">${e(data.email)}</a>
        ${data.max ? '' : '<p>Ссылка на MAX пока недоступна</p>'}
        <div class="contacts-option__social">
          <a href="${e(data.telegram)}">${icon('telegram')} Telegram</a>
          ${data.max
            ? `<a href="${e(data.max)}">${icon('messenger')} MAX</a>`
            : `<span role="button" aria-disabled="true" aria-label="MAX пока недоступен">${icon('messenger')} MAX</span>`}
        </div>
      </article>
    </div>
  </div>`;
}

function renderLocation({ data }) {
  return `<div class="wrap">
    <h2 class="contacts-section-title">Как нас найти</h2>
    <div class="contacts-page-grid">
      <div class="contacts-address">
        ${picture('company/assembly.webp', 'Мастер Raytop собирает световую вывеску', 'contacts-address__photo')}
        <div class="contacts-address__details">
          <small>Адрес</small>
          <a class="contacts-address__location" href="${e(data.mapUrl)}" target="_blank" rel="noopener">${e(data.address)}</a>
          <div class="contacts-address__info">
            <div><small>Режим работы</small><p>${e(data.dailyHours)}</p></div>
            <div><small>Электронная почта</small><a href="mailto:${e(data.email)}">${e(data.email)}</a></div>
          </div>
        </div>
      </div>
      <div class="contacts-map-card">
        ${picture(data.map, 'Карта проезда к производству Raytop')}
        <span class="chip">Яндекс Карты</span>
        <a class="button button--white" href="${e(data.mapUrl)}" target="_blank" rel="noopener">Открыть Яндекс Карты${icon('diagonal')}</a>
      </div>
    </div>
  </div>`;
}

function renderCallback({ data }) {
  const [name, phone] = contactFields('Ваше имя');
  return `<div class="wrap contacts-page-grid">
    <article class="contacts-requisites">
      <h2>Реквизиты</h2>
      <dl>${data.map(([label, value]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>
    </article>
    <div class="contacts-callback" id="callback">
      <h2>Обратный звонок</h2>
      ${demoForm({
        kind: 'contact-callback',
        button: 'Перезвоните мне',
        arrow: false,
        success: 'Заявка на обратный звонок принята в демонстрационном режиме. Данные не отправляются.',
        fields: [
          { ...name, label: 'Ваше имя' },
          { ...phone, label: 'Номер телефона', placeholder: 'Номер телефона' },
          { name: 'channel', label: 'Как с вами связаться?', type: 'radio',
            options: ['Телефон', 'Telegram'], value: 'Телефон' },
          { name: 'consent', label: 'Даю согласие на обработку персональных данных', type: 'checkbox', required: true },
        ],
      })}
    </div>
  </div>`;
}

const sections = [
  { id: 'contact-options', type: 'contact-options', data: contact },
  { id: 'location', type: 'contact-location', data: contacts },
  { id: 'requisites', type: 'contact-callback', data: contactRequisiteRows },
  { id: 'team', type: 'team', data: team },
];

const pageRegistry = {
  'contact-options': { render: renderOptions },
  'contact-location': { render: renderLocation },
  'contact-callback': {
    render: renderCallback,
    mount: (root, block) => mountDemoForm(root.querySelector('[data-demo-form]'), block.id),
  },
};

mountPageShell({ contactsCurrent: 'page' });
const main = document.querySelector('#content');
main.innerHTML = `<nav class="wrap contacts-breadcrumb" aria-label="Хлебные крошки">
  <a href="./">Главная</a><span aria-hidden="true">/</span><span aria-current="page">Контакты</span>
</nav>`;
mountSections(main, sections, pageRegistry);
scrollToFragment();
