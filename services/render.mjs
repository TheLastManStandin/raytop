import { renderCards } from '../articles/render.mjs';
import { articles } from '../data/articles.js';
import { contact } from '../data/contact.js';
import { overview } from './overview.js';
import { renderTopic } from '../blocks/topic.js';
import { renderDocument } from '../blocks/document.mjs';
import { contentBlocks } from '../blocks/content.js';
import { renderLeadDialog } from '../blocks/forms.js';
import { renderSiteHelp } from '../blocks/help.js';
import { renderAccordion, renderPrice } from '../blocks/interactive.js';
import { escape, icon, picture } from '../blocks/shared.js';
import { projectSummaries, projectUrl } from '../data/portfolio.js';
import { homeSectionIds } from '../data/home-layout.js';
import { reviews } from '../data/reviews.js';
import { services } from '../data/services.js';
import { details } from './details.js';
import { hero, works, steps, needs, prices } from './intro.js';
import { metadata } from './meta.js';
import { captions, visuals } from './visuals.js';

export const serviceFiles = ['services.css', 'overview.css', 'intro.css', 'page.js'];
export const servicePages = services.map(item => ({
  ...item, ...details[item.slug], ...visuals[item.slug],
  title: item.title.replaceAll('\u00ad', ''), meta: metadata[item.slug],
}));

// Keep the service links navigable from the home page even without JavaScript.
export function withServiceLinks(html) {
  const section = homeSectionIds.has('services') ? `<section class="block block--services" id="services">
    ${contentBlocks.services.render({ data: { title: 'Услуги', items: services } })}
  </section>` : '';
  return html.replace('<!-- service-links -->', section);
}

export function findService(pathname) {
  if (/^\/services(?:\/(?:index\.html)?)?$/.test(pathname)) return overview;
  const match = /^\/services\/([a-z0-9-]+)(?:\/(?:index\.html)?)?$/.exec(pathname);
  return match && servicePages.find(service => service.slug === match[1]);
}

function portfolio(service) {
  const items = service.cases.map(id => {
    const { hero } = projectSummaries.get(id);
    return {
      title: captions[id].title, text: captions[id].description,
      image: hero.file, alt: hero.alt, url: projectUrl(id),
    };
  });
  return `<section id="portfolio">${contentBlocks.portfolio.render({
    data: { title: 'Портфолио', overview: 'portfolio/', items },
  })}</section>`;
}

function testimonials() {
  return `<section id="reviews">${contentBlocks.reviews.render({
    id: 'reviews', data: { title: 'Отзывы', items: reviews.items, numbered: true },
  })}</section>`;
}

function description({ heading, seo }) {
  return renderTopic({ heading, sections: seo }, { headingClass: 'svc-intro-heading' });
}

function questions(service) {
  const items = service.faq.map(([title, text]) => ({ title, paragraphs: [text] }));
  return `<section id="faq">${renderAccordion({
    id: 'faq', data: { label: 'Частые вопросы', items, expandedFallback: true },
  })}</section>`;
}

function serviceCards({ summaries }) {
  return `<section id="services" aria-labelledby="all-services-title">
    <h2 class="svc-intro-heading" id="all-services-title">Все услуги</h2>
    <ul class="svc-cards">${servicePages.map(({ slug, url, title, image, alt }) => `<li>
      <a class="svc-card" href="${escape(url)}">
        ${picture(image, alt, 'svc-card__photo')}
        <h3>${escape(title)}</h3>
        <p>${escape(summaries[slug])}</p>
        <span>Цена по запросу ${icon('diagonal')}</span>
      </a>
    </li>`).join('')}</ul>
  </section>`;
}

function calculator() {
  return `<section id="price">${renderPrice({ id: 'price', data: { showAudit: false } })}
    <noscript>Для расчёта включите JavaScript или позвоните по телефону <a href="tel:${contact.telephone}">${contact.phone}</a>.</noscript>
  </section>`;
}

function industries(service) {
  return `<section id="industries" aria-labelledby="industries-title">
    <h2 class="svc-intro-heading" id="industries-title">Сферы бизнеса</h2>
    <ul class="svc-sectors">${service.industries.map(item => `<li>${escape(item)}</li>`).join('')}
      <li><a href="./#industries">Все сферы ${icon('diagonal')}</a></li>
    </ul>
  </section>`;
}

function reading() {
  return `<section id="articles" aria-labelledby="reading-title">
    <h2 class="svc-intro-heading" id="reading-title">Читайте также</h2>
    ${renderCards(articles.slice(0, 3), { heading: 'h3' })}
  </section>`;
}

const overviewLayout = [hero, serviceCards, steps, calculator, industries, portfolio, testimonials, description, questions, reading,
  ({ url }) => renderSiteHelp({ id: 'service', servicesHref: url + '#services', industriesHref: url + '#industries', estimateHref: url + '#price' })];

const layout = [hero, works, steps, needs, prices, portfolio, testimonials, description, questions,
  () => renderSiteHelp({ id: 'service', estimateHref: 'contacts/' })];

export function renderServicePage(service, base = '/') {
  const isOverview = service.url === overview.url;
  const sections = isOverview ? overviewLayout : layout;
  return renderDocument({
    ...service.meta, base, url: service.url, current: { currentUrl: service.url },
    pageClass: isOverview ? 'svc-main svc-overview wrap' : 'svc-main wrap',
    stylesheet: isOverview ? 'services/overview.css' : 'services/services.css', scripts: ['services/page.js'],
    body: `
      <nav class="svc-crumbs" aria-label="Хлебные крошки">
        <a href="./">Главная</a><span aria-hidden="true">/</span>
        ${isOverview ? '' : '<a href="services/">Услуги</a><span aria-hidden="true">/</span>'}
        <span aria-current="page">${escape(service.title)}</span>
      </nav>
      <div class="svc-sections">${sections.map(render => render(service)).join('\n')}</div>
      ${renderLeadDialog({ id: 'estimate', title: 'Рассчитать стоимость', description: service.title })}`,
  });
}
