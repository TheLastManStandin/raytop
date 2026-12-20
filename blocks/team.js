import { mountCarousel } from './carousel.js';
import { arrows, asset, escape, picture } from './shared.js';

function slide(member) {
  return `<article class="team-slide">
    <div class="team-portrait-frame"${member.portraitY == null ? '' : ` style="--portrait-y: ${Number(member.portraitY)}%"`}>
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

function mountPortraitVideo(video, reducedMotion, mobile) {
  const portrait = video.closest('.team-portrait-frame');
  let active = false;

  const stop = () => {
    active = false;
    video.pause();
    video.removeAttribute('data-playing');
  };

  const play = () => {
    if (active || reducedMotion.matches || portrait.closest('[inert]')) return;
    active = true;
    preparePortraitVideo(video);
    if (video.currentTime > 0) video.currentTime = 0;
    video.play().catch(error => {
      if (error.name !== 'AbortError') stop();
    });
  };
  portrait.addEventListener('pointerenter', event => {
    if (!mobile.matches && event.pointerType === 'mouse') play();
  });
  const leave = () => { if (!mobile.matches) stop(); };
  portrait.addEventListener('pointerleave', leave);
  portrait.addEventListener('pointercancel', leave);
  video.addEventListener('playing', () => {
    if (active) video.setAttribute('data-playing', '');
  });
  video.addEventListener('error', stop);
  video.addEventListener('transitionend', event => {
    if (event.propertyName === 'opacity' && !active && video.currentTime > 0) video.currentTime = 0;
  });
  return { play, stop };
}

function mountPortraitVideos(viewport, reducedMotion) {
  const videos = [...viewport.querySelectorAll('[data-team-video]')];
  const mobile = matchMedia('(max-width: 650px)');
  const players = new Map(videos.map(video => [video.closest('.team-slide'), mountPortraitVideo(video, reducedMotion, mobile)]));
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const player = players.get(entry.target.closest('.team-slide'));
      if (!entry.isIntersecting) player.stop();
      else if (mobile.matches && entry.intersectionRatio >= 1) player.play();
    }
  }, { threshold: [0, 1] });

  function hide(slide) {
    observer.unobserve(slide.querySelector('.team-portrait-frame'));
    players.get(slide)?.stop();
  }
  function show(slide) {
    if (mobile.matches && !reducedMotion.matches && players.has(slide)) {
      observer.observe(slide.querySelector('.team-portrait-frame'));
    }
  }
  function sync() {
    for (const slide of players.keys()) {
      hide(slide);
      if (!slide.inert) show(slide);
    }
  }
  mobile.addEventListener('change', sync);
  reducedMotion.addEventListener('change', sync);
  sync();

  if (videos.length) {
    const hover = matchMedia('(any-hover: hover)');
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      if (hover.matches && !mobile.matches && !reducedMotion.matches) videos.forEach(preparePortraitVideo);
      preload.disconnect();
    }, { rootMargin: '700px 0px' });
    preload.observe(viewport);
  }
  return { hide, show };
}

export function mountTeam(root) {
  const viewport = root.querySelector('.team-window');
  if (!viewport) return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const portraits = mountPortraitVideos(viewport, reducedMotion);
  mountCarousel(root, {
    viewport,
    columns: '--team-columns',
    describe: slide => slide.querySelector('.team-name').textContent,
    stopSlide: portraits.hide,
    showSlide: portraits.show,
  });
}
