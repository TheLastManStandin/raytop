import { renderFooter } from '../blocks/content.js';
import { mountHeader } from '../blocks/header.js';
import { demoForm, mountDemoForm } from '../blocks/interactive.js';
import { asset, escape, icon, picture } from '../blocks/shared.js';
import { blocks } from '../data/page.js';
import { mountPhotoCarousel, renderPhotoCarousel } from './gallery.js';
import { projects } from './projects.js';

function renderList(title, items) {
  return `${title ? `<p class="portfolio-case__list-title">${escape(title)}</p>` : ''}
    <ul class="portfolio-case__list">${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`;
}

function renderGallery(images) {
  return `<div class="portfolio-case__gallery">
    ${images.map(({ file, alt }) => picture(file, alt, 'portfolio-case__photo')).join('')}
  </div>`;
}

function renderVideo(projectId, caption) {
  const media = escape(asset(`portfolio/${projectId}`));
  const captionId = `${escape(projectId)}-video-caption`;
  return `<figure class="portfolio-case__video">
    <video width="288" height="512" controls playsinline preload="none" tabindex="0"
      poster="${media}-poster.webp" aria-labelledby="${captionId}">
      <source src="${media}.mp4" type="video/mp4">
      <a href="${media}.mp4">Открыть видео</a>
    </video>
    <figcaption id="${captionId}">${escape(caption)}</figcaption>
  </figure>`;
}

function renderSection(projectId, section) {
  const id = `${projectId}-${section.id}`;
  const classes = ['portfolio-case__section'];
  if (section.facts) classes.push('portfolio-case__section--result');
  if (section.videoCaption) classes.push('portfolio-case__section--video');
  return `<section class="${classes.join(' ')}" aria-labelledby="${escape(id)}">
    <h2 id="${escape(id)}" class="portfolio-case__heading">${escape(section.title)}</h2>
    <div class="portfolio-case__body">
      <p class="portfolio-case__intro">${escape(section.intro)}</p>
      ${section.list ? renderList(section.listTitle, section.list) : ''}
      ${section.solutions ? `<ol class="portfolio-case__solutions">
        ${section.solutions.map(solution => `<li>
          <h3>${escape(solution.title)}</h3><p>${escape(solution.description)}</p>
          ${solution.list ? renderList(solution.listTitle, solution.list) : ''}
        </li>`).join('')}
      </ol>` : ''}
      ${section.details ? `<p class="portfolio-case__list-title">${escape(section.listTitle)}</p>
        <ul class="portfolio-case__list">${section.details.map(detail => `
          <li><strong>${escape(detail.title)}.</strong> ${escape(detail.description)}</li>`).join('')}</ul>` : ''}
      ${section.note ? `<p>${escape(section.note)}</p>` : ''}
      ${section.facts ? `<dl class="portfolio-case__facts">${section.facts.map(fact => `
        <div><dt>${escape(fact.title)}</dt><dd>${escape(fact.description)}</dd></div>`).join('')}</dl>` : ''}
      ${section.gallery?.length && section.id !== 'solution' ? renderGallery(section.gallery) : ''}
    </div>
    ${section.videoCaption ? renderVideo(projectId, section.videoCaption) : ''}
    ${section.gallery?.length && section.id === 'solution' ? renderPhotoCarousel(section.gallery) : ''}
  </section>`;
}

function renderPortfolio() {
  return `<section class="portfolio-page__main wrap">
    <h1 class="display-title">Портфолио</h1>
    <div class="portfolio-page__projects">${projects.map(project => `
      <article class="portfolio-project" id="${escape(project.id)}">
        <a href="portfolio/${escape(project.id)}/">
          ${picture(project.hero.file, '', 'portfolio-project__image')}
          <div class="portfolio-project__caption"><h2>${escape(project.title)}</h2>${icon('diagonal')}</div>
          <p>${escape(project.description)}</p>
        </a>
      </article>`).join('')}
    </div>
  </section>`;
}

function renderCase(project) {
  return `<article class="portfolio-detail" data-portfolio-case="${escape(project.id)}">
    <header class="portfolio-hero${project.hero.portrait ? ' portfolio-hero--portrait' : ''}">
      ${picture(project.hero.file, project.hero.alt, 'portfolio-hero__photo', true)}
      <div class="portfolio-hero__content wrap">
        <nav class="portfolio-hero__breadcrumb" aria-label="Хлебные крошки">
          <a href="./">Главная</a><span aria-hidden="true">/</span><a href="portfolio/">Портфолио</a>
        </nav>
        <p class="eyebrow">${escape(project.place)}${project.date ? ` <span class="portfolio-hero__date">· ${escape(project.date)}</span>` : ''}</p>
        <h1 class="display-title">${escape(project.title)}</h1>
      </div>
    </header>
    <div class="portfolio-detail__body wrap">${project.sections.map(section => renderSection(project.id, section)).join('')}</div>
    <section class="portfolio-contact wrap" aria-labelledby="portfolio-contact-title">
      <div class="portfolio-contact__content">
        <h2 id="portfolio-contact-title">Понравился этот проект? Рассчитайте решение под ваш объект</h2>
        <p>Расскажите о задаче, чтобы подобрать материалы, подсветку и способ монтажа.</p>
      </div>
      ${demoForm({
        kind: 'portfolio-lead',
        button: 'Рассчитать стоимость',
        success: 'Расчёт оформлен в демонстрационном режиме. Данные не отправляются.',
        fields: [
          { name: 'name', label: 'Имя', autocomplete: 'name', placeholder: 'Как к вам обращаться', required: true },
          { name: 'phone', label: 'Телефон', type: 'tel', autocomplete: 'tel', placeholder: '+7-912-000-00-00', required: true },
          { name: 'email', label: 'Почта', type: 'email', autocomplete: 'email', placeholder: 'name@example.com' },
          { name: 'project', label: 'Задача', placeholder: 'Что нужно изготовить' },
        ],
      })}
    </section>
  </article>`;
}

const prefix = new URL('portfolio/', document.baseURI).pathname;
const slug = location.pathname.startsWith(prefix) ? location.pathname.slice(prefix.length).split('/')[0] : '';
const project = projects.find(item => item.id === slug);
const visibleIds = new Set(blocks.filter(block => block.visible !== false).map(block => block.id));
document.querySelector('#footer').innerHTML = renderFooter(visibleIds);
mountHeader(document.querySelector('#header'), visibleIds, { portfolioCurrent: project ? 'location' : 'page' });

document.querySelector('#content').innerHTML = project ? renderCase(project) : renderPortfolio();
if (project) {
  document.title = `${project.title} — RAYTOP`;
  document.querySelector('.skip-link').setAttribute('href', `portfolio/${project.id}/#content`);
  mountDemoForm(document.querySelector('[data-demo-form="portfolio-lead"]'), project.id);
  document.querySelectorAll('[data-portfolio-gallery]').forEach(mountPhotoCarousel);
}

if (location.hash) {
  try {
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: 'instant' });
  } catch {
    // Keep the portfolio usable when the URL contains an invalid fragment.
  }
}
