import { mountCarousel } from './carousel.js';
import { arrows, asset, escape, picture } from './shared.js';

function slide(member) {
  return `<article class="team-slide">
    <div class="team-portrait-frame">
      ${picture(member.image, '', 'team-portrait')}
      ${member.video ? `<video class="team-portrait team-portrait--video" data-team-video="${escape(asset(member.video))}"
        preload="auto" muted playsinline aria-hidden="true"></video>` : ''}
    </div>
    <h3 class="team-name">${escape(member.name)}</h3>
    ${member.role ? `<p class="team-role">${escape(member.role)}</p>` : ''}
    ${member.tag ? `<span class="chip">${escape(member.tag)}</span>` : ''}
    ${member.bio ? `<p class="team-bio">${escape(member.bio)}</p>` : ''}
  </article>`;
}

export function renderTeam({ data }) {
  const { items, title } = data;
  return `<div class="wrap">
    <header class="block-heading"><h2>${escape(title)}</h2>${items.length > 1 ? arrows('Листать сотрудников') : ''}</header>
    ${items.length ? `
      <div class="team-window" role="group" aria-label="Сотрудники"${items.length > 1 ? ' tabindex="0"' : ''}>
        <div class="team-track" style="--team-items: ${items.length}">${items.map(slide).join('')}</div>
      </div>
      <p class="visually-hidden" data-team-status aria-live="polite"></p>` : ''}
  </div>`;
}

function preparePortraitVideo(video) {
  if (!video.src) video.src = video.dataset.teamVideo;
}

function mountPortraitVideo(video, reducedMotion) {
  const portrait = video.closest('.team-portrait-frame');
  let hovered = false;

  const stop = () => {
    hovered = false;
    video.pause();
    video.removeAttribute('data-playing');
  };

  portrait.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches || portrait.closest('[inert]')) return;
    hovered = true;
    preparePortraitVideo(video);
    if (video.currentTime > 0) video.currentTime = 0;
    video.play().catch(error => {
      if (error.name !== 'AbortError') stop();
    });
  });
  portrait.addEventListener('pointerleave', stop);
  portrait.addEventListener('pointercancel', stop);
  video.addEventListener('playing', () => {
    if (hovered) video.setAttribute('data-playing', '');
  });
  video.addEventListener('error', stop);
  video.addEventListener('transitionend', event => {
    if (event.propertyName === 'opacity' && !hovered && video.currentTime > 0) video.currentTime = 0;
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) stop();
  });
  return stop;
}

function mountPortraitVideos(viewport, reducedMotion) {
  const videos = [...viewport.querySelectorAll('[data-team-video]')];
  const stops = new Map(videos.map(video => [video.closest('.team-slide'), mountPortraitVideo(video, reducedMotion)]));
  if (videos.length) {
    const hover = matchMedia('(any-hover: hover)');
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      if (hover.matches && !reducedMotion.matches) videos.forEach(preparePortraitVideo);
      observer.disconnect();
    }, { rootMargin: '700px 0px' });
    observer.observe(viewport);
  }
  return stops;
}

export function mountTeam(root) {
  const viewport = root.querySelector('.team-window');
  if (!viewport) return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const stopPortrait = mountPortraitVideos(viewport, reducedMotion);
  mountCarousel(root, {
    viewport,
    columns: '--team-columns',
    describe: slide => slide.querySelector('.team-name').textContent,
    stopSlide: slide => stopPortrait.get(slide)?.(),
  });
}
