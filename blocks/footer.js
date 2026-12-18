import { contact } from '../data/contact.js';
import { footerDocuments, footerLinks, footerProducts } from '../data/navigation.js';
import { renderContactSocialLinks } from './contacts.js';
import { asset, escape as e } from './shared.js';

function brand(visible) {
  return `<a class="brand" href="#${visible.has('hero') ? 'hero' : 'content'}" aria-label="Raytop — главная"><img src="${asset('mark.svg')}" alt="" width="24" height="24">RAYTOP</a>`;
}

const anchorLinks = (links, visible, contactsCurrent) => links.filter(([, id, href]) => href || visible.has(id))
  .map(([label, id, href]) => `<a href="${e(href ?? `#${id}`)}"${id === 'contacts' && contactsCurrent ? ' aria-current="page"' : ''}>${e(label)}</a>`).join('');

function footerColumn(title, links) {
  return `<div class="footer-column"><h3>${e(title)}</h3>${links}</div>`;
}

export function renderFooter(visible, { contactsCurrent } = {}) {
  const links = items => items.map(([title, url]) => `<a href="${e(url)}">${e(title)}</a>`).join('');
  return `<footer class="footer">
    <div class="wrap footer-grid">
      <div class="footer-identity">
        ${brand(visible)}
        <p>Кастомное производство световых решений<br>полного цикла в Москве</p>
        <a class="footer-phone" href="tel:${e(contact.telephone)}">${e(contact.phone)}</a>
        <small>${e(contact.dailyHours)} по Мск</small>
        ${renderContactSocialLinks(contact)}
        <p>${e(contact.address)}</p>
        <a href="mailto:${e(contact.email)}">${e(contact.email)}</a>
      </div>
      ${footerColumn('Компания', anchorLinks(footerLinks, visible, contactsCurrent))}
      ${footerColumn('Продукция', links(footerProducts))}
      ${footerColumn('Документы', links(footerDocuments))}
      <p class="footer-copyright">© 2026 RAYTOP. Производство наружной рекламы.</p>
    </div>
  </footer>`;
}
