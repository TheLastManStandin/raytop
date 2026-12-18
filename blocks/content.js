import {
  arrows, asset, escape, icon, inform, link, mountDialog, mountRail, picture, placeholderLink,
} from './shared.js';
import { renderContacts } from './contacts.js';
import { mountLeadDialog, renderLeadDialog } from './forms.js';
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
        ${picture(item.image, '', '', false, item.position)}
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
      ${data.items.map((item, index) => `<button type="button" class="service-row${index === 0 ? ' is-active' : ''}" data-service="${index}">
        <span class="service-title">${e(item.title)}</span>
        <span class="service-text">${e(item.text)}</span>
        ${icon('diagonal', 'service-arrow')}
      </button>`).join('')}
      ${data.items.length ? `<div class="service-frame" data-service-frame aria-hidden="true">
        ${data.items.map((item, index) => `<div class="service-frame__slide${index === 0 ? ' is-current' : ''}" data-service-picture="${index}">${picture(item.image, '', 'service-picture', false, item.position)}</div>`).join('')}
      </div>` : ''}
    </div>
  </div>`;
}

function mountServices(root, { data }) {
  const list = root.querySelector('.service-list');
  const rows = [...root.querySelectorAll('[data-service]')];
  const frame = root.querySelector('[data-service-frame]');
  if (!frame) return;
  const slides = [...frame.querySelectorAll('[data-service-picture]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const rotation = 7 * Math.PI / 180;
  let active = 0;
  let pending = false;

  function paint() {
    pending = false;
    const threshold = window.innerHeight / 2;
    const bounds = list.getBoundingClientRect();
    const centers = rows.map(row => {
      const area = row.getBoundingClientRect();
      return area.top + area.height / 2;
    });

    // The frame follows the viewport centre only between the second and penultimate rows.
    const inset = centers.length >= 3 ? 1 : 0;
    const first = centers[inset];
    const last = centers[centers.length - 1 - inset];
    const center = Math.min(last, Math.max(first, threshold));
    const halfHeight = Math.min(first - bounds.top, bounds.bottom - last);
    const maxHeight = (2 * halfHeight - frame.offsetWidth * Math.sin(rotation)) / Math.cos(rotation);
    frame.style.setProperty('--service-frame-center', `${center - bounds.top}px`);
    frame.style.setProperty('--service-frame-max-height', `${Math.max(1, maxHeight)}px`);

    // Image progress uses all row centres, independently of the position clamp.
    // Browser scroll offsets are rounded to device pixels. Snap within one CSS pixel
    // so a row exactly at the viewport centre always displays its complete photo.
    const imageCenter = centers.find(value => Math.abs(value - threshold) < 1) ?? threshold;
    const upper = centers.findIndex(value => value > imageCenter);
    const current = upper === -1 ? centers.length - 1 : Math.max(0, upper - 1);
    const next = Math.min(current + 1, centers.length - 1);
    const progress = current === next ? 0 : Math.max(0, Math.min(1, (imageCenter - centers[current]) / (centers[next] - centers[current])));
    const nearest = progress < 0.5 ? current : next;

    if (nearest !== active) {
      rows[active].classList.remove('is-active');
      rows[nearest].classList.add('is-active');
      active = nearest;
    }
    const base = motion.matches ? nearest : current;
    const reveal = !motion.matches && current !== next && progress > 0;
    slides.forEach((slide, index) => {
      slide.classList.toggle('is-current', index === base);
      slide.classList.toggle('is-next', reveal && index === next);
    });
    frame.style.setProperty('--service-reveal', `${(1 - progress) * 100}%`);
  }

  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(paint);
    }
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  motion.addEventListener('change', schedule);
  const resize = new ResizeObserver(schedule);
  resize.observe(list);
  rows.forEach(row => resize.observe(row));

  const preload = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    for (const image of frame.querySelectorAll('img')) {
      image.loading = 'eager';
      image.decode().catch(() => {});
    }
    preload.disconnect();
  }, { rootMargin: '800px 0px' });
  preload.observe(list);

  rows.forEach((row, index) => {
    row.addEventListener('click', () => inform(`Подробнее об услуге «${data.items[index].title.replaceAll('\u00ad', '')}» — скоро.`));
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

function renderGuarantees({ data }) {
  return `<div class="wrap">
    <h2 class="eyebrow">${e(data.title)}</h2>
    <div class="guarantee-grid">${data.cards.map(({ value, title, text, contract }) => `
      <article class="guarantee-card${contract ? ' guarantee-card--contract' : ''}">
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
    ${picture(data.media, 'Производство световых конструкций Raytop', 'about-media')}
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
        ${item.image ? picture(item.image, '', '', false, item.position) : ''}
        <div><h3>${e(item.title)}</h3><p>${e(item.text)}</p>${icon('diagonal')}</div>
      </a>`).join('')}</div>
    ${data.more ? `<div class="portfolio-more">${link('Все проекты', data.more, 'white')}</div>` : ''}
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
      ${data.items.map(item => `<a class="article-card" href="${e(item.url ?? placeholderLink)}">
        ${picture(item.image)}<div><h3>${e(item.title)}</h3>${icon('diagonal')}</div>
      </a>`).join('')}
    </div>
  </div>`;
}

function renderSeoText({ data }) {
  return `<p class="wrap">${e(data.text)}</p>`;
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
