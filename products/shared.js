import { contentBlocks } from '../blocks/content.js';
import { renderAccordion, renderPrice } from '../blocks/interactive.js';
import { articles } from '../data/articles.js';
import { contact } from '../data/contact.js';
import { faq } from '../data/faq.js';
import { industries } from '../data/industries.js';
import { portfolioItems, projectUrl } from '../data/portfolio.js';
import { reviews } from '../data/reviews.js';
import { photoPositions } from './images.js';

const sections = {
  price: {
    render: renderPrice,
    data: product => ({
      showAudit: false,
      title: 'Рассчитайте стоимость конструкции',
      ...(product.level === 2 && {
        construction: {
          select: true, value: product.id,
          options: [product, ...product.children].map(({ id, title }) => ({ value: id, label: title })),
        },
      }),
    }),
  },
  faq: {
    render: renderAccordion,
    data: product => product.faq?.length ? {
      ...faq,
      items: product.faq.map(([title, answer]) => ({ title, paragraphs: [answer] })),
    } : faq,
  },
  industries: { ...contentBlocks.industries, data: () => industries },
  reviews: { ...contentBlocks.reviews, data: () => ({ title: 'Отзывы клиентов Raytop', items: reviews.items }) },
  articles: { ...contentBlocks.articles, data: () => ({ title: 'Экспертные статьи', items: articles }) },
  portfolio: {
    ...contentBlocks.portfolio,
    data: product => ({
      title: product.otherProjects ? 'Другие проекты Raytop' : product.level === 1 ? 'Портфолио' : 'Примеры работ',
      more: 'portfolio/',
      items: product.otherProjects ? portfolioItems.slice(0, 2) : product.cases.map(id => {
        const entry = portfolioItems.find(item => item.url === projectUrl(id));
        return { ...entry, position: photoPositions[entry.image] };
      }),
    }),
  },
};

export function renderShared(id, product) {
  const section = sections[id];
  const type = id === 'faq' ? 'accordion' : id;
  return `<section class="block block--${type}" id="${id}" data-catalog-block>
    ${section.render({ id, data: section.data(product) })}
    ${id === 'price' ? `<noscript><p class="wrap">Для расчёта включите JavaScript или позвоните по телефону <a href="tel:${contact.telephone}">${contact.phone}</a>.</p></noscript>` : ''}
  </section>`;
}
