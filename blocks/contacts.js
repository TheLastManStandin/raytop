import { renderLeadDialog } from './forms.js';
import { escape as e, icon, picture } from './shared.js';

export function renderContactSocialLinks(contact) {
  return `<div class="social-links">
    <a href="${e(contact.telegram)}" aria-label="Telegram">${icon('telegram')}</a>
    ${contact.max
      ? `<a href="${e(contact.max)}" aria-label="MAX">${icon('messenger')}</a>`
      : `<span class="header-messenger-unavailable" role="img" aria-label="MAX пока недоступен" title="MAX пока недоступен">${icon('messenger')}</span>`}
  </div>`;
}

export function renderContacts({ data, id }) {
  if (data.variant === 'company') return renderCompanyContacts({ data, id });
  return `<div class="wrap contact-grid">
    <div class="contact-card">
      <span class="chip">Контакты</span>
      <div>
        <div class="contact-item"><small>Адрес</small><span>${e(data.address)}</span></div>
        <div class="contact-item"><small>Режим работы</small><span>${e(data.hours)}</span><div>Ежедневно</div></div>
        <div class="contact-item"><small>Телефон</small><a href="tel:${e(data.telephone)}">${e(data.phone)}</a></div>
        <div class="contact-item"><small>Электронная почта</small><a href="mailto:${e(data.email)}">${e(data.email)}</a></div>
        <small>Социальные сети</small>
        ${renderContactSocialLinks(data)}
      </div>
    </div>
    <div class="contact-map">${picture(data.map, 'Карта проезда к производству Raytop')}</div>
    <div class="excursion-card">
      <h2>${e(data.title)}</h2><p>${e(data.text)}</p>
      <button class="button button--black" type="button" data-dialog-open>Записаться на экскурсию${icon('diagonal')}</button>
    </div>
    ${renderLeadDialog({ ...data.excursion, id: `${id}-excursion` })}
  </div>`;
}

function renderCompanyContacts({ data, id }) {
  const maps = 'https://yandex.ru/maps/?text=' + encodeURIComponent('Raytop, ' + data.address);
  return `<div class="wrap company-contacts">
    <h2 class="company-section-title">Контакты</h2>
    <div class="company-contacts__grid">
      <div class="company-contacts__card">
        <a class="company-contacts__phone" href="tel:${e(data.telephone)}">${e(data.phone)}</a>
        <a class="company-contacts__email" href="mailto:${e(data.email)}">${e(data.email)}</a>
        <p>${e(data.address)}</p>
        <p class="company-contacts__hours">${e(data.dailyHours)} по Москве</p>
        <div class="company-contacts__social">
          <a href="${e(data.telegram)}">${icon('telegram')} Telegram</a>
          ${data.max ? `<a href="${e(data.max)}">${icon('messenger')} MAX</a>` : `<span aria-label="MAX пока недоступен">${icon('messenger')} MAX</span>`}
        </div>
        <button class="button button--yellow" type="button" data-dialog-open>Заказать звонок${icon('diagonal')}</button>
      </div>
      <div class="company-contacts__map">
        ${picture(data.map, 'Карта проезда к производству Raytop')}
        <span class="chip">Яндекс Карты</span>
        <a class="button button--white" href="${e(maps)}" target="_blank" rel="noopener">Открыть Яндекс Карты${icon('diagonal')}</a>
      </div>
    </div>
    ${renderLeadDialog({ id: `${id}-callback`, title: 'Заказать звонок' })}
  </div>`;
}
