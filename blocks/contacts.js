import { renderLeadDialog } from './forms.js';
import { escape as e, icon, picture, placeholderLink } from './shared.js';

export function renderContactSocialLinks(contact) {
  return `<div class="social-links">
    <a href="${e(contact.telegram)}" aria-label="Telegram">${icon('telegram')}</a>
    <a href="${e(contact.max ?? placeholderLink)}" aria-label="${contact.max ? 'MAX' : 'Мессенджер'}">${icon('messenger')}</a>
  </div>`;
}

export function renderContacts({ data, id }) {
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
