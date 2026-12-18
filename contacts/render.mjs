import { readFile } from 'node:fs/promises';
import { renderFooter } from '../blocks/footer.js';
import { renderHeader } from '../blocks/header.js';
import { escape as e } from '../blocks/shared.js';
import { contact, contactRequisiteRows } from '../data/contact.js';
import { homeSectionIds } from '../data/home-layout.js';

export function contactsPagePath(pathname) {
  return /^\/contacts(?:\/(?:index\.html)?)?$/.test(pathname);
}

function renderFallback() {
  return `<noscript><div class="wrap contacts-fallback">
    <nav class="contacts-breadcrumb" aria-label="Хлебные крошки">
      <a href="./">Главная</a><span aria-hidden="true">/</span><span aria-current="page">Контакты</span>
    </nav>
    <h1 class="display-title">Контакты</h1>
    <div class="contacts-page-grid">
      <section class="contacts-requisites">
        <h2>Как нас найти</h2>
        <p><a href="tel:${e(contact.telephone)}">${e(contact.phone)}</a></p>
        <p><a href="mailto:${e(contact.email)}">${e(contact.email)}</a></p>
        <p>${e(contact.address)}</p>
        <p>${e(contact.dailyHours)}</p>
        <p><a href="${e(contact.telegram)}">Telegram</a></p>
        <p><a href="${e(contact.mapUrl)}">Открыть Яндекс Карты</a></p>
        <div id="callback" class="contacts-fallback__callback">
          <h2>Обратный звонок</h2>
          <p>Позвоните по указанному телефону или включите JavaScript для демонстрационной формы.</p>
        </div>
      </section>
      <section class="contacts-requisites">
        <h2>Реквизиты</h2>
        <dl>${contactRequisiteRows.map(([label, value]) => `<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>
      </section>
    </div>
  </div></noscript>`;
}

export async function renderContactsPage(base = '/') {
  const template = await readFile(new URL('index.html', import.meta.url), 'utf8');
  return template
    .replace('<base href="/">', `<base href="${e(base)}">`)
    .replace('<!-- contacts-header -->', renderHeader(homeSectionIds, { contactsCurrent: 'page' }))
    .replace('<!-- contacts-fallback -->', renderFallback())
    .replace('<!-- contacts-footer -->', renderFooter(homeSectionIds, { contactsCurrent: 'page' }));
}
