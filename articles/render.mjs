import { renderDocument } from '../blocks/document.mjs';
import { readFile } from 'node:fs/promises';
import { renderLeadDialog } from '../blocks/forms.js';
import { escape, icon, link, picture } from '../blocks/shared.js';
import { articles } from '../data/articles.js';
import { contact } from '../data/contact.js';

const label = 'Экспертные статьи';
const catalogUrl = 'articles/';
const introduction = 'Как выбрать вывеску, сравнить сметы и спланировать освещение до начала ремонта. Делимся опытом производства и монтажа.';
const bySlug = new Map(articles.map(article => [article.slug, article]));
const siteLinks = [
  ['Услуги', './#services'], ['Для бизнеса', './#industries'],
  ['Портфолио', 'portfolio/'], ['Контакты', 'contacts/'],
];

function breadcrumbs(article) {
  return `<nav class="expert-breadcrumb" aria-label="Хлебные крошки">
    <ol><li><a href="./">Главная</a></li>
      <li>${article ? `<a href="${catalogUrl}">${label}</a>` : `<span aria-current="page">${label}</span>`}</li>
      ${article ? `<li><span aria-current="page" class="expert-breadcrumb__title">${escape(article.title)}</span><span aria-current="page" class="expert-breadcrumb__category">${escape(article.category)}</span></li>` : ''}
    </ol>
  </nav>`;
}

function metadata(article) {
  return `<div class="expert-metadata"><span class="chip">${escape(article.category)}</span>
    <span>${Math.ceil(article.words / 220)} мин чтения</span></div>`;
}

function renderCards(items, related = false) {
  const heading = related ? 'h3' : 'h2';
  return `<ul class="expert-cards${related ? ' expert-cards--related' : ''}">
    ${items.map(article => `<li>
      <a class="expert-card" href="${article.url}" aria-labelledby="title-${article.slug}">
        ${picture(article.image, '', 'expert-card__photo')}
        <div class="expert-card__content">
          ${metadata(article)}
          <${heading} id="title-${article.slug}">${escape(article.title)}</${heading}>
          ${related ? '' : `<p>${escape(article.description)}</p>`}
          <span class="expert-card__read">Читать статью ${icon('diagonal')}</span>
        </div>
      </a>
    </li>`).join('')}
  </ul>`;
}

function renderContact() {
  const estimate = './#price';
  return `<div class="expert-contact">
    <section class="expert-question" aria-labelledby="expert-question-title">
      <div><h2 id="expert-question-title">Вопрос технологу</h2>
        <p>Пришлите эскиз или фото объекта. Подскажем, как реализовать идею.</p></div>
      <div class="expert-actions">
        ${link('Задать вопрос', contact.telegram, 'black', false)}
        ${link('Рассчитать стоимость', estimate, 'white', false)}
      </div>
    </section>
    <div class="expert-contact__bottom">
      <nav class="expert-section-links" aria-label="Разделы сайта"><ul>
        ${siteLinks.map(([name, href]) => `<li><a href="${href}">${name}${icon('diagonal')}</a></li>`).join('')}
      </ul></nav>
      <section class="expert-help" aria-labelledby="expert-help-title">
        <h2 id="expert-help-title">Поможем с выбором</h2>
        <p>Расскажите о задаче и бюджете. Предложим варианты конструкции и рассчитаем стоимость.</p>
        <div class="expert-actions">
          ${link('Рассчитать стоимость', estimate, 'yellow')}
          <a class="button button--white" data-callback href="contacts/#callback">Заказать звонок</a>
        </div>
        ${renderLeadDialog({ id: 'expert-callback', title: 'Заказать звонок' })}
      </section>
    </div>
  </div>`;
}

function renderCatalog() {
  return `<div class="wrap expert-catalog">
    ${breadcrumbs()}
    <div class="expert-catalog__intro"><h1 class="display-title">${label}</h1><p>${introduction}</p></div>
    ${renderCards(articles)}
    ${renderContact()}
  </div>`;
}

async function renderArticle(article) {
  const content = await readFile(new URL(`content/${article.slug}.html`, import.meta.url), 'utf8');
  const [, lead, body] = content.match(/^(<div class="article-lead">[\s\S]*?<\/div>)\s*([\s\S]*)$/);
  const sections = [...body.matchAll(/<h2 id="([a-z0-9-]+)">([^<]+)<\/h2>/g)];
  const contents = `<ol>${sections.map(([, id, title]) => `<li><a href="${article.url}#${id}">${title}</a></li>`).join('')}</ol>`;
  return `<div class="wrap expert-detail">
    ${breadcrumbs(article)}
    <article>
      <header class="expert-hero">
        <div>${metadata(article)}<h1>${escape(article.title)}</h1></div>
        ${picture(article.image, article.alt, 'expert-hero__photo', true)}
      </header>
      <div class="expert-reading">
        ${lead}
        <nav class="expert-toc expert-toc--desktop" aria-labelledby="expert-toc-title">
          <h2 id="expert-toc-title">Содержание</h2>
          ${contents}
        </nav>
        <details class="expert-toc expert-toc--mobile">
          <summary>Содержание</summary>
          <nav aria-label="Содержание статьи">${contents}</nav>
        </details>
        <div class="expert-prose">${body}</div>
        <ul class="expert-context-links" aria-label="По теме статьи">
          ${article.links.map(([name, href]) => `<li><a href="${href}">${escape(name)} ${icon('diagonal')}</a></li>`).join('')}
        </ul>
      </div>
    </article>
    ${renderContact()}
    <section class="expert-related" aria-labelledby="expert-related-title">
      <h2 id="expert-related-title" class="display-title">Читайте также</h2>
      ${renderCards(article.related.map(slug => bySlug.get(slug)), true)}
    </section>
  </div>`;
}

export function articleSlug(pathname) {
  const match = pathname.match(/^\/articles(?:\/([a-z0-9-]+))?(?:\/(?:index\.html)?)?$/);
  return match ? match[1] ?? '' : null;
}

export async function renderArticlesPage(slug = '', base = '/') {
  const article = bySlug.get(slug);
  if (slug && !article) return null;
  const title = `${article?.title ?? label} — RAYTOP`;
  const description = article?.description ?? introduction;
  const url = article?.url ?? catalogUrl;
  const body = article ? await renderArticle(article) : renderCatalog();
  return renderDocument({
    title, description, base, url, body, type: article ? 'article' : 'website',
    current: { articlesCurrent: article ? 'location' : 'page' },
    pageClass: 'expert-page', stylesheet: 'articles/articles.css', scripts: ['articles/page.js'],
  });
}
