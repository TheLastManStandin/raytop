import {
  arrows, asset, escape, icon, inform, link, mountDialog, mountRail, picture, placeholderLink,
} from './shared.js';
import { mountLeadDialog, renderLeadDialog } from './interactive.js';
import { mountPhotoStrip, renderPhotoStrip } from './photo-strip.js';
import { mountTeam, renderTeam } from './team.js';
import {
  contact, footerDocuments, footerLinks, footerProducts, headerLinks,
} from '../data/page.js';

const e = escape;
const lines = values => values.map(e).join('<br> ');
const heading = (label, text, muted = '') => `<header class="section-intro">
  <p class="eyebrow">${e(label)}</p>
  <h2>${e(text)}${muted ? ` <span class="muted">${e(muted)}</span>` : ''}</h2>
</header>`;

function social() {
  return `<div class="social-links">
    <a href="${e(contact.telegram)}" aria-label="Telegram">${icon('telegram')}</a>
    <a href="${placeholderLink}" aria-label="Мессенджер">${icon('messenger')}</a>
  </div>`;
}

function brand(visible) {
  return `<a class="brand" href="#${visible.has('hero') ? 'hero' : 'content'}" aria-label="Raytop — главная"><img src="${asset('mark.svg')}" alt="" width="24" height="24">RAYTOP</a>`;
}

const anchorLinks = (links, visible) => links.filter(([, id]) => visible.has(id))
  .map(([label, id]) => `<a href="#${e(id)}">${e(label)}</a>`).join('');

export function renderHeader(visible) {
  return `<header class="site-header wrap">
    ${brand(visible)}
    <div class="header-address"><span>${e(contact.address)}</span><span>Ежедневно с 9:00 до 19:00</span></div>
    <nav id="site-nav" class="site-nav" aria-label="Главная навигация">${anchorLinks(headerLinks, visible)}</nav>
    ${social()}
    <a class="header-phone" href="tel:${e(contact.telephone)}" aria-label="Позвонить ${e(contact.phone)}">${icon('phone')}<span>${e(contact.phone)}</span></a>
    <button class="menu-toggle" type="button" aria-controls="site-nav" aria-expanded="false">
      <span></span><span></span><span class="visually-hidden">Меню</span>
    </button>
  </header>`;
}

export function mountHeader(root) {
  const button = root.querySelector('.menu-toggle');
  const menu = root.querySelector('.site-nav');
  const close = () => button.setAttribute('aria-expanded', 'false');
  button.addEventListener('click', () => {
    button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') === 'false'));
  });
  menu.addEventListener('click', event => { if (event.target.closest('a')) close(); });
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      close();
      button.focus();
    }
  });

  const viewport = document.scrollingElement;
  const touch = matchMedia('(pointer: coarse)');
  let extremeY = Math.max(0, viewport.scrollTop);
  let hidden = false;
  window.addEventListener('scroll', () => {
    const maxY = viewport.scrollHeight - viewport.clientHeight;
    const y = Math.max(0, Math.min(viewport.scrollTop, maxY));
    const threshold = touch.matches ? 24 : 8;
    if (y === 0) {
      hidden = false;
      extremeY = 0;
      root.removeAttribute('data-hidden');
      return;
    }

    // Measure a reversal from the furthest position reached, including short gestures.
    extremeY = hidden ? Math.max(extremeY, y) : Math.min(extremeY, y);
    if (Math.abs(y - extremeY) < threshold) return;

    hidden = !hidden;
    extremeY = y;
    root.toggleAttribute('data-hidden', hidden);
    if (hidden) close();
  }, { passive: true });
}

function footerColumn(title, links) {
  return `<div class="footer-column"><h3>${e(title)}</h3>${links}</div>`;
}

export function renderFooter(visible) {
  const links = items => items.map(([title, url]) => `<a href="${e(url)}">${e(title)}</a>`).join('');
  return `<footer class="footer">
    <div class="wrap footer-grid">
      <div class="footer-identity">
        ${brand(visible)}
        <p>Кастомное производство световых решений<br>полного цикла в Москве</p>
        <a class="footer-phone" href="tel:${e(contact.telephone)}">${e(contact.phone)}</a>
        <small>Ежедневно с 9:00 до 19:00 по Мск</small>
        ${social()}
        <p>${e(contact.address)}</p>
        <a href="mailto:${e(contact.email)}">${e(contact.email)}</a>
      </div>
      ${footerColumn('Компания', anchorLinks(footerLinks, visible))}
      ${footerColumn('Продукция', links(footerProducts))}
      ${footerColumn('Документы', links(footerDocuments))}
      <p class="footer-copyright">© 2026 RAYTOP. Производство наружной рекламы.</p>
    </div>
  </footer>`;
}

function renderHero({ data }, visible) {
  const media = data.backgroundVideo;
  return `${media ? `<div class="hero-media" aria-hidden="true">
    <video muted loop playsinline preload="none" data-hero-video="${e(asset(media.file))}"
      ${media.poster ? `poster="${e(asset(media.poster))}"` : ''}></video>
    </div>` : ''}
    <div class="hero-body wrap">
    <div class="hero-intro"><h1>${e(data.title)}</h1><p>${lines(data.lines)}</p></div>
    <div class="hero-actions"><p>${lines(data.prompt)}</p>
      <div class="hero-buttons">
        ${link('Смотреть каталог', data.catalog, 'yellow')}
        ${visible.has(data.calculation) ? link('Рассчитать стоимость', `#${data.calculation}`, 'black', false) : ''}
      </div>
    </div>
    </div>
    ${media ? `<div class="hero-media-controls">
      <button class="hero-media-toggle" type="button" aria-label="Воспроизвести фоновое видео" data-playing="false">
        ${icon('play', 'hero-play-icon')}${icon('pause', 'hero-pause-icon')}
      </button>
      <button class="hero-sound-toggle" type="button" data-muted="true">
        ${icon('volume', 'hero-volume-icon')}${icon('mute', 'hero-mute-icon')}
        <span>Включить звук</span>
      </button>
    </div>` : ''}`;
}

function mountHero(root) {
  const video = root.querySelector('[data-hero-video]');
  if (!video) return;
  const controls = root.querySelector('.hero-media-controls');
  const control = controls.querySelector('.hero-media-toggle');
  const sound = controls.querySelector('.hero-sound-toggle');
  const soundLabel = sound.querySelector('span');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let wantsPlayback = !reducedMotion.matches;
  let inView = false;
  video.muted = reducedMotion.matches;

  const play = async () => {
    if (!video.hasAttribute('src')) video.src = video.dataset.heroVideo;
    try {
      await video.play();
    } catch (error) {
      if (error.name === 'NotAllowedError' && !video.muted && wantsPlayback && inView) {
        video.muted = true;
        await video.play().catch(() => {});
      }
    }
  };
  const updateControl = () => {
    control.dataset.playing = String(!video.paused);
    control.setAttribute('aria-label', video.paused ? 'Воспроизвести фоновое видео' : 'Приостановить фоновое видео');
  };
  control.addEventListener('click', () => {
    wantsPlayback = video.paused;
    if (wantsPlayback) play();
    else video.pause();
  });
  sound.addEventListener('click', () => {
    video.muted = !video.muted;
    if (!video.muted && video.paused) {
      wantsPlayback = true;
      play();
    }
  });
  video.addEventListener('play', updateControl);
  video.addEventListener('pause', updateControl);
  video.addEventListener('volumechange', () => {
    sound.dataset.muted = String(video.muted);
    soundLabel.textContent = video.muted ? 'Включить звук' : 'Выключить звук';
  });
  video.addEventListener('error', () => { controls.hidden = true; });
  reducedMotion.addEventListener('change', event => {
    if (event.matches) {
      wantsPlayback = false;
      video.pause();
    }
  });
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!inView) video.pause();
    else if (wantsPlayback) play();
  });
  observer.observe(root);
}

function renderProducts({ data }) {
  return `<div class="wrap">
    <header class="block-heading"><h2 class="display-title">${e(data.title)}</h2>${arrows('Листать продукцию')}</header>
    <div class="rail product-rail" data-rail aria-label="Категории продукции">
      ${data.items.map(item => `<a class="product-card" href="${e(item.url)}">
        ${picture(item.image)}
        <span class="product-card-label">
          <span class="product-card-title">${e(item.title)}${icon('diagonal')}</span>
          ${item.text ? `<span class="product-card-copy">${e(item.text)}</span>` : ''}
        </span>
      </a>`).join('')}
    </div>
  </div>`;
}

function renderServices({ data }) {
  return `<div class="wrap">
    ${heading(data.label, data.title, data.muted)}
    <div class="service-list">
      ${data.items.map((item, index) => `<button type="button" class="service-row" data-service="${index}">
        <span class="service-title">${e(item.title)}</span>
        ${picture(item.image, '', 'service-picture')}
        <span class="service-text">${e(item.text)}</span>
        ${icon('diagonal', 'service-arrow')}
      </button>`).join('')}
    </div>
  </div>`;
}

function mountServices(root, { data }) {
  const rows = [...root.querySelectorAll('[data-service]')];
  let active = -1;
  let pending = false;
  function paint() {
    pending = false;
    const threshold = window.innerHeight * 0.6;
    let nearest = 0;
    let distance = Number.POSITIVE_INFINITY;
    rows.forEach((row, index) => {
      const area = row.getBoundingClientRect();
      const delta = Math.abs(area.top + area.height / 2 - threshold);
      if (delta < distance) {
        nearest = index;
        distance = delta;
      }
    });
    if (nearest === active) return;
    rows[active]?.classList.remove('is-active');
    rows[nearest]?.classList.add('is-active');
    active = nearest;
  }
  window.addEventListener('scroll', () => {
    if (!pending) {
      pending = true;
      requestAnimationFrame(paint);
    }
  }, { passive: true });
  rows.forEach((row, index) => {
    row.addEventListener('click', () => inform(`Подробнее об услуге «${data.items[index].title}» — скоро.`));
  });
  paint();
}

function renderClients({ data }) {
  return `<nav class="wrap clients-line" aria-label="Сайты клиентов Raytop">
    ${data.items.map(({ name, logo, url }) => `<a class="client-sign" href="${e(url)}" target="_blank" rel="noopener">
      ${picture(logo, name)}
    </a>`).join('')}
  </nav>`;
}

function deadlineChart(milestones) {
  const percentage = value => Math.max(0, Math.min(100, Number(value) || 0));
  return `<figure class="milestones" aria-label="Сроки этапов работы">
    <ol class="milestones-plot">
      ${milestones.map(({ label, duration, guideHeight, badgeHeight, color }) => `
        <li class="milestone" style="--guide-height:${percentage(guideHeight)}%;--badge-height:${percentage(badgeHeight)}%">
          <span class="milestone-label">${e(label)}</span>
          <span class="milestone-duration milestone-duration--${e(color)}">${e(duration)}</span>
        </li>`).join('')}
    </ol>
  </figure>`;
}

function renderGuarantees({ data }) {
  return `<div class="wrap">
    ${heading(data.label, data.title)}
    <div class="guarantee-grid">${data.cards.map(card => `
      <article class="guarantee-card guarantee-card--${e(card.variant)}">
        ${card.image ? picture(card.image, '', 'guarantee-photo') : ''}
        ${card.tag ? `<span class="chip">${e(card.tag)}</span>` : ''}
        <div class="guarantee-content">
          ${card.metric ? `<p class="guarantee-metric">${e(card.metric)} <span>${e(card.unit)}</span></p>` : ''}
          <h3>${e(card.title)}</h3>
          ${card.text ? `<p>${e(card.text)}</p>` : ''}
          ${card.details ? `<ul>${card.details.map(detail => `<li>${e(detail)}</li>`).join('')}</ul>` : ''}
          ${card.note ? `<p class="guarantee-note">${e(card.note)}</p>` : ''}
        </div>
        ${card.milestones ? deadlineChart(card.milestones) : ''}
      </article>`).join('')}
    </div>
  </div>`;
}

function renderAbout({ data }) {
  return `<div class="wrap">
    <div class="about-split">
      <p class="eyebrow">${e(data.label)}</p>
      <div><h2 class="display-title">${e(data.title)}</h2><p>${e(data.introduction)} <span class="muted">${e(data.description)}</span></p></div>
    </div>
    ${picture(data.media, 'Производство световых конструкций Raytop', 'about-media')}
    <div class="about-split about-stats">
      <div></div>
      <div>
        <div class="stats-line">${data.stats.map(([value, name]) =>
          `<div><strong>${e(value)}</strong><span>${e(name)}</span></div>`).join('')}</div>
        <p>${e(data.statement)} <span class="muted">${e(data.detail)}</span></p>
        <p class="about-note">${e(data.note)}</p>
      </div>
    </div>
  </div>`;
}

function industryImages(images, amount) {
  const picked = [...images];
  for (let index = picked.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [picked[index], picked[other]] = [picked[other], picked[index]];
  }
  return picked.slice(0, amount).map(image => picture(image, 'Пример вывески Raytop')).join('');
}

function renderIndustries({ data, id }) {
  const firstText = e(data.items[0]?.text);
  const copyId = e(`${id}-description`);
  return `<div class="wrap industry-layout">
    <div class="industry-menu" role="group" aria-label="Направления бизнеса">
      ${data.items.map((item, index) => `<button type="button" data-industry="${index}" aria-pressed="${index === 0}" aria-controls="${copyId}">
        ${e(item.title)}${icon('diagonal')}
      </button>${index === 0 ? `<p class="industry-menu-copy" data-industry-menu-copy aria-hidden="true">${firstText}</p>` : ''}`).join('')}
    </div>
    <div class="industry-detail">
      <h2>${e(data.title)}</h2>
      <p class="industry-copy" id="${copyId}" data-industry-copy role="status">${firstText}</p>
      <div class="industry-photos" data-industry-photos aria-live="polite">${picture(data.images[0], 'Пример вывески Raytop')}</div>
      <h3>${e(data.prompt)}</h3><p>${e(data.description)}</p>
      <button class="button button--yellow" type="button" data-dialog-open>Оставить заявку${icon('diagonal')}</button>
    </div>
    ${renderLeadDialog({ ...data.lead, id: `${id}-lead` })}
  </div>`;
}

function mountIndustries(root, { data }) {
  const photos = root.querySelector('[data-industry-photos]');
  const copy = root.querySelector('[data-industry-copy]');
  const menuCopy = root.querySelector('[data-industry-menu-copy]');
  let active = 0;
  const buttons = [...root.querySelectorAll('[data-industry]')];
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (index === active) return;
      buttons[active].setAttribute('aria-pressed', 'false');
      active = index;
      button.setAttribute('aria-pressed', 'true');
      const { text, imagesCount } = data.items[index];
      copy.textContent = text ?? '';
      menuCopy.textContent = text ?? '';
      button.after(menuCopy);
      photos.innerHTML = industryImages(data.images, imagesCount);
    });
  });
  mountLeadDialog(root);
}

function renderPortfolio({ data }) {
  return `<div class="wrap">
    <h2 class="display-title">${e(data.title)}</h2>
    <div class="portfolio-grid">${data.items.map(item => `
      <a class="case-card${item.image ? '' : ' case-card--text'}" href="${e(item.url ?? placeholderLink)}">
        ${item.image ? picture(item.image) : ''}
        <div><h3>${e(item.title)}</h3><p>${e(item.text)}</p>${icon('diagonal')}</div>
      </a>`).join('')}</div>
  </div>`;
}

function renderReviews({ data, id }) {
  return `<div class="wrap">
    <header class="block-heading">
      <div><p class="eyebrow">${e(data.label)}</p><h2 class="review-heading">${e(data.title)} <span class="muted">${e(data.muted)}</span></h2></div>
      ${arrows('Листать отзывы')}
    </header>
    <div class="rail reviews-rail" data-rail data-wrap-fit aria-label="Отзывы клиентов">
      ${data.items.map((item, index) => `<article class="review-card">
        <button type="button" data-review="${index}" data-dialog-open aria-label="Смотреть отзыв: ${e(item.name)}">
          ${picture(item.image)}<span class="play-icon">${icon('play')}</span>
        </button>
        <p>${e(item.quote)}</p><strong>${e(item.name)}</strong><small>${e(item.role)}</small>
      </article>`).join('')}
    </div>
    <dialog class="site-dialog review-dialog" aria-labelledby="${e(id)}-dialog-title">
      <button type="button" class="dialog-close" data-dialog-close aria-label="Закрыть">×</button>
      <h2 id="${e(id)}-dialog-title">Отзыв</h2><div data-review-content></div>
    </dialog>
  </div>`;
}

function mountReviews(root, { data }) {
  const dialog = root.querySelector('dialog');
  const content = dialog.querySelector('[data-review-content]');
  const title = dialog.querySelector('h2');
  root.querySelectorAll('[data-review]').forEach(button => {
    button.addEventListener('click', () => {
      const item = data.items[Number(button.dataset.review)];
      title.textContent = item.name;
      content.innerHTML = `${item.video
        ? `<video controls playsinline src="${e(item.video)}" poster="${e(asset(item.image))}"></video>`
        : `${picture(item.image, '', 'review-poster')}<p class="muted">Видео готовится</p>`}
        <p>${e(item.quote)}</p><small>${e(item.role)}</small>`;
    });
  });
  dialog.addEventListener('close', () => dialog.querySelector('video')?.pause());
  mountDialog(root);
  mountRail(root);
}

function renderPlaceholder({ data }) {
  return `<div class="wrap">
    <div class="placeholder-panel ${data.dark ? 'placeholder-panel--dark' : ''}">
      <h2>${e(data.title)}</h2><p>${e(data.message)}</p>
    </div>
  </div>`;
}

function renderPartners({ data }) {
  return `<div class="wrap">
    <header class="partner-heading"><h2 class="display-title">${e(data.title)}</h2>
      <p>${e(data.text)} <span class="muted">${e(data.muted)}</span></p>
    </header>
    <div class="partners-grid">${data.cards.map(card => `
      <article class="partner-card partner-card--${e(card.variant || 'plain')}">
        ${card.image ? picture(card.image) : ''}
        ${card.tag ? `<span class="chip">${e(card.tag)}</span>` : ''}
        <div><h3>${e(card.title)}</h3><p>${e(card.text)}</p></div>
      </article>`).join('')}
    </div>
    <div class="partner-cta"><p>${e(data.prompt)}</p>${link('Узнать подробности', placeholderLink)}</div>
  </div>`;
}

function renderArticles({ data }) {
  return `<div class="wrap">
    <header class="block-heading"><h2>${e(data.title)}</h2>${arrows('Листать статьи')}</header>
    <div class="rail article-rail" data-rail data-wrap-fit aria-label="Экспертные статьи">
      ${data.items.map(item => `<a class="article-card" href="${placeholderLink}">
        ${picture(item.image)}<div><h3>${e(item.title)}</h3>${icon('diagonal')}</div>
      </a>`).join('')}
    </div>
  </div>`;
}

function renderContacts({ data, id }) {
  return `<div class="wrap contact-grid">
    <div class="contact-card">
      <span class="chip">Контакты</span>
      <div>
        <div class="contact-item"><small>Адрес</small><span>${e(data.address)}</span></div>
        <div class="contact-item"><small>Режим работы</small><span>${e(data.hours)}</span><div>Ежедневно</div></div>
        <div class="contact-item"><small>Телефон</small><a href="tel:${e(data.telephone)}">${e(data.phone)}</a></div>
        <div class="contact-item"><small>Электронная почта</small><a href="mailto:${e(data.email)}">${e(data.email)}</a></div>
        <small>Социальные сети</small>
        ${social()}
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

export const contentBlocks = {
  hero: { render: renderHero, mount: mountHero },
  products: { render: renderProducts, mount: mountRail },
  services: { render: renderServices, mount: mountServices },
  clients: { render: renderClients },
  guarantees: { render: renderGuarantees },
  about: { render: renderAbout },
  'photo-strip': { render: renderPhotoStrip, mount: mountPhotoStrip },
  industries: { render: renderIndustries, mount: mountIndustries },
  portfolio: { render: renderPortfolio },
  reviews: { render: renderReviews, mount: mountReviews },
  placeholder: { render: renderPlaceholder },
  partners: { render: renderPartners },
  team: { render: renderTeam, mount: mountTeam },
  articles: { render: renderArticles, mount: mountRail },
  contacts: { render: renderContacts, mount: mountLeadDialog },
};
