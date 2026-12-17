import { arrows, mountSwipe, picture } from '../blocks/shared.js';

export function renderPhotoCarousel(images) {
  const canRotate = images.length > 1;
  return `<div class="portfolio-gallery" data-portfolio-gallery>
    ${canRotate ? arrows('Листать фотографии проекта') : ''}
    <div class="portfolio-gallery__viewport" role="group" aria-label="Фотогалерея проекта"${canRotate ? ' tabindex="0"' : ''}>
      <div class="portfolio-gallery__track" style="--gallery-items: ${images.length}">
        ${images.map(({ file, alt }) => picture(file, alt, 'portfolio-case__photo')).join('')}
      </div>
    </div>
    ${canRotate ? '<p class="visually-hidden" data-gallery-status aria-live="polite"></p>' : ''}
  </div>`;
}

export function mountPhotoCarousel(root) {
  const viewport = root.querySelector('.portfolio-gallery__viewport');
  const track = viewport.firstElementChild;
  const photos = [...track.children];
  if (photos.length < 2) return;

  const status = root.querySelector('[data-gallery-status]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let animation;
  let queued = 0;
  let nearViewport = false;

  const visibleCount = () => Number(getComputedStyle(track).getPropertyValue('--gallery-columns'));

  function syncVisibility() {
    const count = visibleCount();
    [...track.children].forEach((photo, index) => {
      photo.inert = index >= count;
      if (photo.inert) photo.setAttribute('aria-hidden', 'true');
      else photo.removeAttribute('aria-hidden');
      if (nearViewport && (index <= count || index === photos.length - 1)) {
        photo.loading = 'eager';
      }
    });
  }

  function advance(step) {
    queued += step;
    if (animation || !queued) return;

    const direction = Math.sign(queued);
    queued -= direction;
    const forward = direction > 0;
    const photo = forward ? track.firstElementChild : track.lastElementChild;

    function rotate() {
      if (forward) track.append(photo);
      else track.prepend(photo);
      syncVisibility();
      const current = track.firstElementChild;
      status.textContent = `${photos.indexOf(current) + 1} из ${photos.length}. ${current.alt}`;
      if (queued) queueMicrotask(() => advance(0));
    }

    if (reducedMotion.matches) {
      rotate();
      return;
    }

    const [first, second] = track.children;
    const stride = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    let copy;
    if (!forward || photos.length <= visibleCount()) {
      // Fill the gap at the wrap point until the original photo moves into place.
      copy = photo.cloneNode();
      copy.loading = 'eager';
      copy.inert = true;
      copy.setAttribute('aria-hidden', 'true');
      if (forward) track.append(copy);
      else track.prepend(copy);
    }
    const offsets = forward ? [0, -stride] : [-stride, 0];
    animation = track.animate(offsets.map(offset => ({ transform: `translateX(${offset}px)` })), {
      duration: 440,
      easing: 'cubic-bezier(.22, 1, .36, 1)',
      fill: 'both',
    });
    animation.onfinish = () => {
      copy?.remove();
      animation.cancel();
      animation = undefined;
      rotate();
    };
  }

  syncVisibility();
  const preload = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    nearViewport = true;
    preload.disconnect();
    if (!animation) syncVisibility();
  }, { rootMargin: '600px 0px' });
  preload.observe(viewport);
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
