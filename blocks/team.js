import { arrows, asset, escape, mountSwipe, picture } from './shared.js';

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
  const track = viewport.firstElementChild;
  if (track.children.length < 2) return;
  const status = root.querySelector('[data-team-status]');
  let animation;
  let queued = 0;

  const visibleCount = () => Number(getComputedStyle(track).getPropertyValue('--team-columns'));
  const syncVisibility = () => {
    const count = visibleCount();
    [...track.children].forEach((card, index) => {
      card.inert = index >= count;
      if (card.inert) {
        card.setAttribute('aria-hidden', 'true');
        stopPortrait.get(card)?.();
      } else {
        card.removeAttribute('aria-hidden');
      }
    });
  };

  const advance = step => {
    queued += step;
    if (animation || !queued) return;
    const direction = Math.sign(queued);
    queued -= direction;
    const forward = direction > 0;
    const card = forward ? track.firstElementChild : track.lastElementChild;
    const rotate = () => {
      stopPortrait.get(card)?.();
      if (forward) track.append(card);
      else track.prepend(card);
      syncVisibility();
      status.textContent = track.firstElementChild.querySelector('.team-name').textContent;
    };
    if (reducedMotion.matches) {
      rotate();
      if (queued) queueMicrotask(() => advance(0));
      return;
    }

    const [first, second] = track.children;
    const stride = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    // Keep a static copy across the seam until the real card moves into place.
    let copy;
    if (!forward || track.children.length <= visibleCount()) {
      copy = card.cloneNode(true);
      copy.querySelector('video')?.remove();
      copy.querySelector('img')?.setAttribute('loading', 'eager');
      copy.inert = true;
      copy.setAttribute('aria-hidden', 'true');
      if (forward) track.append(copy);
      else track.prepend(copy);
    }
    const offsets = forward ? [0, -stride] : [-stride, 0];
    animation = track.animate(offsets.map(offset => ({ transform: `translateX(${offset}px)` })), {
      duration: 440, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both',
    });
    animation.onfinish = () => {
      copy?.remove();
      animation.cancel();
      animation = undefined;
      rotate();
      advance(0);
    };
  };

  syncVisibility();
  new ResizeObserver(() => {
    if (animation) animation.finish();
    else syncVisibility();
  }).observe(viewport);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) animation?.finish();
  });
  root.querySelectorAll('[data-rail-step]').forEach(button => {
    button.addEventListener('click', () => advance(Number(button.dataset.railStep)));
  });
  viewport.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    advance(event.key === 'ArrowRight' ? 1 : -1);
  });
  mountSwipe(viewport, advance);
}
