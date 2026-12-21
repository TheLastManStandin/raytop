const entity = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escape = value => String(value ?? '').replace(/[&<>"']/g, character => entity[character]);
export const asset = name => `assets/${name}`;
export const placeholderLink = '404.html';

const icons = {
  diagonal: '<path d="M5 19 19 5M8 5h11v11"/>',
  left: '<path d="M23 12H2m8-8-8 8 8 8"/>',
  right: '<path d="M1 12h21m-8-8 8 8-8 8"/>',
  download: '<path d="M12 2v13m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  play: '<path d="m9 5 12 7-12 7z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="2.5"/>',
  volume: '<path d="M12 5 7 9H3v6h4l5 4zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  mute: '<path d="M12 5 7 9H3v6h4l5 4zM16 9l5 6m0-6-5 6"/>',
  telegram: '<path d="M2 10.5 22 3l-4 18-6-5-3 3 .5-5 9-8-11 7z" fill="currentColor" stroke="none"/>',
  messenger: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2m.2 14a4.2 4.2 0 1 0-4-2.8l-.6 2.4 2.3-.6c.7.6 1.5 1 2.3 1"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>',
  phone: '<path d="M7 3 4 5c0 8 7 15 15 15l2-3-5-3-2 2c-3-1-5-3-6-6l2-2z" fill="currentColor" stroke="none"/>',
};

export function icon(name, className = '') {
  return `<svg class="${escape(className)}" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? ''}</svg>`;
}

export function link(label, href, variant = 'black', arrow = true) {
  return `<a class="button button--${escape(variant)}" href="${escape(href)}">${escape(label)}${arrow ? icon('diagonal') : ''}</a>`;
}

export function picture(file, alt = '', className = '', eager = false, position) {
  if (!file) return `<span class="image-fallback ${escape(className)}" aria-hidden="true"></span>`;
  const crop = position ? ` style="object-position:${escape(position)}"` : '';
  return `<img class="${escape(className)}"${crop} src="${escape(asset(file))}" alt="${escape(alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
}

export function arrows(label) {
  return `<div class="rail-arrows" aria-label="${escape(label)}">
    <button class="rail-arrow" type="button" data-rail-step="-1" aria-label="Назад">${icon('left')}</button>
    <button class="rail-arrow" type="button" data-rail-step="1" aria-label="Вперёд">${icon('right')}</button>
  </div>`;
}

export function mountSwipe(track, step) {
  let touchStart;
  let swipedUntil = 0;
  track.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') touchStart = [event.clientX, event.clientY];
  });
  track.addEventListener('pointerup', event => {
    if (!touchStart) return;
    const dx = event.clientX - touchStart[0];
    const dy = event.clientY - touchStart[1];
    touchStart = undefined;
    if (Math.abs(dx) >= 32 && Math.abs(dx) > Math.abs(dy)) {
      swipedUntil = performance.now() + 350;
      step(dx < 0 ? 1 : -1);
    }
  });
  track.addEventListener('pointercancel', () => { touchStart = undefined; });
  track.addEventListener('click', event => {
    if (performance.now() < swipedUntil) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
}

export function mountRail(root) {
  const track = root.querySelector('[data-rail]');
  if (!track) return;
  const previous = root.querySelector('[data-rail-step="-1"]');
  const next = root.querySelector('[data-rail-step="1"]');
  const canRotate = () => track.hasAttribute('data-wrap-fit') && track.children.length > 1;
  let position = 0;
  const cardPositions = () => {
    const max = Math.max(0, track.scrollWidth - track.clientWidth);
    const start = track.firstElementChild?.offsetLeft ?? 0;
    return [...new Set([...track.children].map(card => Math.min(max, card.offsetLeft - start)))];
  };
  const update = () => {
    const positions = cardPositions();
    if (!positions.length) return;
    const rotate = positions.length === 1 && canRotate();
    if (previous) previous.disabled = !rotate && position <= 0;
    if (next) next.disabled = !rotate && position >= positions.length - 1;
  };
  const step = direction => {
    const positions = cardPositions();
    if (!positions.length) return;
    if (positions.length === 1 && canRotate()) {
      if (direction > 0) track.append(track.firstElementChild);
      else track.prepend(track.lastElementChild);
      return;
    }
    position = Math.min(positions.length - 1, Math.max(0, position + direction));
    track.scrollTo({ left: positions[position] });
    update();
  };
  const resize = new ResizeObserver(() => {
    position = Math.min(position, Math.max(0, cardPositions().length - 1));
    track.scrollTo({ left: cardPositions()[position] ?? 0, behavior: 'instant' });
    update();
  });
  resize.observe(track);
  previous?.addEventListener('click', () => step(-1));
  next?.addEventListener('click', () => step(1));
  mountSwipe(track, step);
  track.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  });
  update();
}

export function inform(message) {
  const region = document.getElementById('site-status');
  if (!region) return;
  clearTimeout(inform.timeout);
  region.textContent = message;
  region.classList.add('is-visible');
  inform.timeout = setTimeout(() => region.classList.remove('is-visible'), 4500);
}

export function mountDialog(root, {
  dialog = root.querySelector('dialog'),
  triggers = root.querySelectorAll('[data-dialog-open]'),
} = {}) {
  if (!dialog) return;
  let opener;
  triggers.forEach(button => {
    button.addEventListener('click', event => {
      event.preventDefault();
      opener = button;
      dialog.showModal();
    });
  });
  dialog.addEventListener('click', event => {
    const area = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < area.left || event.clientX > area.right ||
      event.clientY < area.top || event.clientY > area.bottom)) dialog.close();
  });
  dialog.querySelector('[data-dialog-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener?.focus());
}
