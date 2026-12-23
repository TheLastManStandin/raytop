import { mountSwipe } from './shared.js';

function preloadImage(slide, eager = true) {
  const image = slide.matches('img') ? slide : slide.querySelector('img');
  if (image) image.loading = eager ? 'eager' : 'lazy';
}

export function mountCarousel(root, { viewport, columns, describe, stopSlide, showSlide, preloadNeighbors = false, windowSize }) {
  const track = viewport.firstElementChild;
  const slides = [...track.children];
  if (slides.length < 2) return;

  const status = root.querySelector('[aria-live="polite"]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let animation;
  let queued = 0;
  let nearViewport = false;

  const capacity = () => windowSize ?? Number(getComputedStyle(track).getPropertyValue(columns));
  function syncVisibility() {
    const ordered = [...track.children];
    const count = capacity();
    if (windowSize) {
      // Keep the next photos ready without loading the entire strip.
      ordered.forEach((slide, index) => {
        slide.hidden = index >= count;
        if (nearViewport) preloadImage(slide, !slide.hidden);
      });
    }
    const right = windowSize ? viewport.getBoundingClientRect().right : null;
    ordered.forEach((slide, index) => {
      slide.inert = index >= count || (right !== null && slide.getBoundingClientRect().left >= right);
      if (slide.inert) {
        slide.setAttribute('aria-hidden', 'true');
        stopSlide?.(slide);
      } else {
        slide.removeAttribute('aria-hidden');
        showSlide?.(slide);
      }
      if (nearViewport && preloadNeighbors && (index <= count || index === slides.length - 1)) preloadImage(slide);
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

    let copy;
    if (!forward || slides.length <= capacity()) {
      // Fill the gap at the wrap point with a static copy during the transition.
      copy = slide.cloneNode(true);
      copy.hidden = false;
      copy.querySelector('video')?.remove();
      preloadImage(copy);
      copy.inert = true;
      copy.setAttribute('aria-hidden', 'true');
      if (forward) track.append(copy);
      else track.prepend(copy);
    } else if (windowSize) {
      const incoming = track.children[windowSize];
      incoming.hidden = false;
      preloadImage(incoming);
    }
    // On a backward step the prepended slide determines the distance.
    const [first, second] = track.children;
    const stride = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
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
  if (preloadNeighbors || windowSize) {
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
