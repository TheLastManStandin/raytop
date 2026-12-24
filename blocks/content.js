import {
  arrows, asset, escape, icon, link, mountDialog, mountRail, picture, placeholderLink,
} from './shared.js';
import { renderTopic } from './topic.js';
import { renderContacts } from './contacts.js';
import { mountLeadDialog } from './forms.js';
import { mountIndustries, renderIndustries } from './industries.js';
import { mountPhotoStrip, renderPhotoStrip } from './photo-strip.js';
import { mountTeam, renderTeam } from './team.js';

const e = escape;
const lines = values => values.map(e).join('<br> ');
const heading = (label, text, muted = '') => `<header class="section-intro">
  <p class="eyebrow">${e(label)}</p>
  <h2>${e(text)}${muted ? ` <span class="muted">${e(muted)}</span>` : ''}</h2>
</header>`;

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
        ${picture(item.image, item.alt ?? '', '', false, item.position)}
        <span class="product-card-label">
          <span class="product-card-title">${e(item.title)}${icon('diagonal')}</span>
          ${item.text ? `<span class="product-card-copy">${e(item.text)}</span>` : ''}
        </span>
      </a>`).join('')}
    </div>
  </div>`;
}

function serviceRows(items, preview = false) {
  return items.map((item, index) => {
    const text = `<span class="service-title">${e(item.title)}</span>
      <span class="service-text">${e(item.text)}</span>`;
    const photo = preview ? `
      <span class="service-frame" data-service-frame aria-hidden="true"><span class="service-frame__clip">${picture(item.image, '', 'service-picture', false, item.position)}</span></span>` : '';
    return `<a class="service-row" data-service="${index}" href="${e(item.url)}">${text}${photo}${icon('diagonal', 'service-arrow')}</a>`;
  }).join('');
}

function renderServices({ data }) {
  return `<div class="wrap">
    <h2 class="services-heading">${e(data.title)}</h2>
    <div class="service-list">${serviceRows(data.items)}</div>
  </div>`;
}

function mountServices(root, { data }) {
  const list = root.querySelector('.service-list');
  const compact = matchMedia('(max-width: 650px), (pointer: coarse)');
  let rows = [];
  let hovered = null;
  let focused = null;
  let keyboard = false;
  let lastPointer;

  function paint() {
    const active = compact.matches ? null : (keyboard ? focused : hovered);
    for (const row of rows) {
      const open = row === active;
      row.classList.toggle('is-active', open);
    }
  }

  // Respond to actual pointer movement, not boundary events emitted when the
  // expanding rows rearrange under an otherwise stationary mouse pointer.
  list.ownerDocument.addEventListener('pointermove', event => {
    if (compact.matches || event.pointerType === 'touch') return;
    if (lastPointer && event.clientX === lastPointer[0] && event.clientY === lastPointer[1]) return;
    lastPointer = [event.clientX, event.clientY];
    if (!list.contains(event.target)) {
      if (hovered) {
        hovered = null;
        paint();
      }
      return;
    }
    const row = event.target.closest('[data-service]');
    if (!row || (hovered === row && !keyboard)) return;
    hovered = row;
    keyboard = false;
    paint();
  }, { passive: true });
  list.ownerDocument.documentElement.addEventListener('pointerleave', () => {
    hovered = null;
    lastPointer = undefined;
    paint();
  });
  list.addEventListener('focusin', event => {
    focused = event.target.closest('[data-service]');
    if (focused && (focused.matches(':focus-visible') || !hovered)) {
      keyboard = true;
      paint();
    }
  });
  list.addEventListener('focusout', event => {
    if (list.contains(event.relatedTarget)) return;
    focused = null;
    keyboard = false;
    paint();
  });
  const preload = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    for (const image of list.querySelectorAll('img')) {
      image.loading = 'eager';
      image.decode().catch(() => {});
    }
    preload.disconnect();
  }, { rootMargin: '800px 0px' });

  // The list without photos is also the fallback before JavaScript runs.
  function syncLayout() {
    preload.disconnect();
    hovered = focused = null;
    lastPointer = undefined;
    keyboard = false;
    const focusIndex = list.querySelector(':focus')?.dataset.service;
    list.innerHTML = serviceRows(data.items, !compact.matches);
    rows = list.querySelectorAll('[data-service]');
    rows[focusIndex]?.focus({ preventScroll: true });
    if (!compact.matches) preload.observe(list);
  }
  compact.addEventListener('change', syncLayout);
  if (!compact.matches) syncLayout();
}

function renderClients({ data }) {
  return `${data.title ? `<h2 class="wrap clients-title">${e(data.title)}</h2>` : ''}<nav class="wrap clients-line" aria-label="Сайты клиентов Raytop">
    ${data.items.map(({ name, logo, url }) => `<a class="client-sign" href="${e(url)}" target="_blank" rel="noopener">
      ${picture(logo, name)}
    </a>`).join('')}
  </nav>`;
}

function renderGuarantees({ data }) {
  return `<div class="wrap">
    <h2 class="eyebrow">${e(data.title)}</h2>
    <div class="guarantee-grid">${data.cards.map(({ value, title, text }) => `
      <article class="guarantee-card">
        <h3><span class="guarantee-value">${e(value)}</span> ${e(title)}</h3>
        <p>${e(text)}</p>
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
    ${picture(data.media.file, data.media.alt, 'about-media', false, data.media.position)}
    <div class="about-split about-stats">
      <div></div>
      <div>
        <div class="stats-line">${data.stats.map(({ value, title }) =>
          `<div><strong>${e(value)}</strong><span>${e(title)}</span></div>`).join('')}</div>
        <p>${e(data.statement)} <span class="muted">${e(data.detail)}</span></p>
        <p class="about-note">${e(data.note)}</p>
      </div>
    </div>
  </div>`;
}

function renderPortfolio({ data }) {
  return `<div class="wrap">
    <h2 class="display-title">${e(data.title)}</h2>
    ${data.overview ? `<a class="portfolio-overview" href="${e(data.overview)}">Все проекты${icon('diagonal')}</a>` : ''}
    <div class="portfolio-grid">${data.items.map(item => `
      <a class="case-card${item.image ? '' : ' case-card--text'}" href="${e(item.url ?? placeholderLink)}">
        ${item.image ? picture(item.image, item.alt ?? '', '', false, item.position) : ''}
        <div><h3>${e(item.title)}</h3><p>${e(item.text)}</p>${icon('diagonal')}</div>
      </a>`).join('')}</div>
    ${data.more ? `<div class="portfolio-more">${link('Все проекты', data.more, 'white')}</div>` : ''}
  </div>`;
}

function renderReviews({ data, id }) {
  return `<div class="wrap">
    <header class="block-heading">
      <div>${data.label ? `<p class="eyebrow">${e(data.label)}</p>` : ''}<h2 class="review-heading">${e(data.title)}${data.muted ? ` <span class="muted">${e(data.muted)}</span>` : ''}</h2></div>
      ${arrows('Листать отзывы')}
    </header>
    <div class="rail reviews-rail" data-rail data-wrap-fit aria-label="Отзывы клиентов">
      ${data.items.map((item, index) => `<article class="review-card">
        ${data.numbered ? `<span class="review-index" aria-hidden="true">${String(index + 1).padStart(2, '0')} / ${String(data.items.length).padStart(2, '0')}</span>` : ''}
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
        ${card.image ? picture(card.image, card.alt) : ''}
        ${card.tag ? `<span class="chip">${e(card.tag)}</span>` : ''}
        <div><h3>${e(card.title)}</h3><p>${e(card.text)}</p></div>
      </article>`).join('')}
    </div>
    <div class="partner-cta"><p>${e(data.prompt)}</p>${link('Узнать подробности', 'cooperation/')}</div>
  </div>`;
}

function renderArticles({ data }) {
  return `<div class="wrap">
    <header class="block-heading"><h2>${e(data.title)}</h2>${arrows('Листать статьи')}</header>
    <div class="rail article-rail" data-rail data-wrap-fit aria-label="Экспертные статьи">
      ${data.items.map(item => `<a class="article-card" href="${e(item.url ?? placeholderLink)}">
        ${picture(item.image)}<div><h3>${e(item.title)}</h3>${icon('diagonal')}</div>
      </a>`).join('')}
    </div>
  </div>`;
}

function renderSeoText({ data }) {
  return renderTopic(data, { wrap: true, embedded: true });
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
  'seo-text': { render: renderSeoText },
  contacts: { render: renderContacts, mount: mountLeadDialog },
};
