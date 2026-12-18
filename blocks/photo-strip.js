import { asset, escape, picture } from './shared.js';

const desktopScrollPerCard = 280;
const mobileScrollPerCard = 180;
const scrollFactor = 0.7;

export function renderPhotoStrip({ data }) {
  const { items, note } = data;
  return `<div class="photo-strip-content">
    ${items.length ? `
      <div class="photo-strip-viewport" aria-hidden="true">
        <div class="photo-strip-track">
          <div class="photo-strip-sequence">${items.map(file => picture(file)).join('')}</div>
        </div>
      </div>` : ''}
    <div class="photo-strip-note">
      <img src="${asset('mark.svg')}" width="24" height="24" alt="">
      <p>${escape(note)}</p>
    </div>
  </div>`;
}

export function mountPhotoStrip(root) {
  const viewport = root.querySelector('.photo-strip-viewport');
  if (!viewport) return;
  const track = viewport.firstElementChild;
  const sequence = track.firstElementChild;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 650px)');
  let sequenceWidth = 0;
  let cardStride = 0;
  let position = 0;

  function updatePosition() {
    if (!sequenceWidth) return;
    if (!preference.matches) {
      const scrollPerCard = mobile.matches ? mobileScrollPerCard : desktopScrollPerCard;
      position = -root.getBoundingClientRect().top * scrollFactor / scrollPerCard;
    }
    const distance = position * cardStride;
    const offset = ((distance % sequenceWidth) + sequenceWidth) % sequenceWidth;
    // Keep a complete sequence before the viewport so the tilted edge stays covered.
    track.style.transform = `translate3d(${-(sequenceWidth + offset)}px, 0, 0)`;
  }

  function sizeTrack() {
    const width = sequence.getBoundingClientRect().width;
    if (!width || !viewport.clientWidth) return;
    sequenceWidth = width;
    cardStride = width / sequence.children.length;
    const repeats = Math.ceil((viewport.clientWidth + cardStride) / width) + 2;
    if (repeats !== track.children.length) {
      track.replaceChildren(sequence, ...Array.from({ length: repeats - 1 }, () => sequence.cloneNode(true)));
    }
    updatePosition();
  }

  window.addEventListener('scroll', updatePosition, { passive: true });
  preference.addEventListener('change', updatePosition);
  const resize = new ResizeObserver(sizeTrack);
  resize.observe(viewport);
  resize.observe(sequence);
  sizeTrack();

  const preload = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    track.querySelectorAll('img').forEach(image => { image.loading = 'eager'; });
    preload.disconnect();
  }, { rootMargin: '700px 0px' });
  preload.observe(viewport);
}
