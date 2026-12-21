import { renderDocument } from '../blocks/document.mjs';
import { contentBlocks } from '../blocks/content.js';
import { renderLeadDialog } from '../blocks/forms.js';
import { renderSiteHelp } from '../blocks/help.js';
import { renderAccordion } from '../blocks/interactive.js';
import { escape } from '../blocks/shared.js';
import { projectSummaries, projectUrl } from '../data/portfolio.js';
import { homeSectionIds } from '../data/home-layout.js';
import { reviews } from '../data/reviews.js';
import { services } from '../data/services.js';
import { details } from './details.js';
import { hero, works, steps, needs, prices } from './intro.js';
import { metadata } from './meta.js';
import { captions, visuals } from './visuals.js';

export const serviceFiles = ['services.css', 'intro.css', 'page.js'];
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

function description(service) {
  return `<section class="svc-description">
    <h2 class="svc-intro-heading">${escape(service.heading)}</h2>
    <div>${service.seo.map(([title, text]) => `<h3>${escape(title)}</h3><p>${escape(text)}</p>`).join('')}</div>
  </section>`;
}

function questions(service) {
  const items = service.faq.map(([title, text]) => ({ title, paragraphs: [text] }));
  return `<section id="faq">${renderAccordion({
    id: 'faq', data: { label: 'Частые вопросы', items, expandedFallback: true },
  })}</section>`;
}

const layout = [hero, works, steps, needs, prices, portfolio, testimonials, description, questions,
  () => renderSiteHelp({ id: 'service', estimateHref: 'contacts/' })];

export function renderServicePage(service, base = '/') {
  return renderDocument({
    ...service.meta, base, url: service.url, current: { servicesCurrent: 'location' },
    pageClass: 'svc-main wrap', stylesheet: 'services/services.css', scripts: ['services/page.js'],
    body: `
      <nav class="svc-crumbs" aria-label="Хлебные крошки">
        <a href="./">Главная</a><span aria-hidden="true">/</span><span aria-current="page">${escape(service.title)}</span>
      </nav>
      <div class="svc-sections">${layout.map(render => render(service)).join('\n')}</div>
      ${renderLeadDialog({ id: 'estimate', title: 'Рассчитать стоимость', description: service.title })}`,
  });
}
