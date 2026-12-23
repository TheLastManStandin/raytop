import { mountSwipe } from './shared.js';

function preloadImage(slide) {
  const image = slide.matches('img') ? slide : slide.querySelector('img');
  if (image) image.loading = 'eager';
}

export function mountCarousel(root, { viewport, columns, describe, stopSlide, showSlide, preloadNeighbors = false, variableWidth = false }) {
  const track = viewport.firstElementChild;
  const slides = [...track.children];
  if (slides.length < 2) return;

  const status = root.querySelector('[aria-live="polite"]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let animation;
  let queued = 0;
  let nearViewport = false;

  const visibleCount = () => Number(getComputedStyle(track).getPropertyValue(columns));
  function syncVisibility() {
    const count = visibleCount();
    [...track.children].forEach((slide, index) => {
      slide.inert = index >= count;
      if (slide.inert) {
        slide.setAttribute('aria-hidden', 'true');
        stopSlide?.(slide);
      } else {
        slide.removeAttribute('aria-hidden');
        showSlide?.(slide);
      }
      if (nearViewport && (index <= count || index === slides.length - 1)) preloadImage(slide);
    });
  }

  function advance(step) {
    queued += step;
    if (animation || !queued) return;

    const direction = Math.sign(queued);
    queued -= direction;
    const forward = direction > 0;
    const slide = forward ? track.firstElementChild : track.lastElementChild;

    function rotate() {
      stopSlide?.(slide);
      if (forward) track.append(slide);
      else track.prepend(slide);
      syncVisibility();
      const current = track.firstElementChild;
      status.textContent = describe(current, slides.indexOf(current) + 1, slides.length);
      if (queued) queueMicrotask(() => advance(0));
    }

    if (reducedMotion.matches) {
      rotate();
      return;
    }

    // Mixed aspect ratios change the width of both slides when the pair changes.
    if (variableWidth) {
      rotate();
      track.animate([{ opacity: .5, transform: `translateX(${direction * 18}px)` }, { opacity: 1, transform: 'none' }], {
        duration: 220, easing: 'ease-out',
      });
      return;
    }

    const [first, second] = track.children;
    const stride = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    let copy;
    if (!forward || slides.length <= visibleCount()) {
      // Fill the gap at the wrap point with a static copy during the transition.
      copy = slide.cloneNode(true);
      copy.querySelector('video')?.remove();
      preloadImage(copy);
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
  if (preloadNeighbors) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      nearViewport = true;
      observer.disconnect();
      if (!animation) syncVisibility();
    }, { rootMargin: '600px 0px' });
    observer.observe(viewport);
  }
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
