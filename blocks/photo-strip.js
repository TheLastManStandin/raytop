import { asset, escape, icon, picture } from './shared.js';

const speed = 45;

export function renderPhotoStrip({ data }) {
  const { items, note } = data;
  return `<div class="photo-strip-content">
    ${items.length ? `
      <div class="photo-strip-viewport" aria-hidden="true">
        <div class="photo-strip-track">
          <div class="photo-strip-group">
            <div class="photo-strip-sequence">${items.map(file => picture(file)).join('')}</div>
          </div>
          <div class="photo-strip-group"></div>
        </div>
      </div>` : ''}
    <div class="photo-strip-note">
      <div class="photo-strip-note-top">
        <img src="${asset('mark.svg')}" width="24" height="24" alt="">
        ${items.length ? `<button class="photo-strip-toggle" type="button" aria-label="Запустить ленту фотографий" data-playing="false">
          ${icon('play', 'photo-strip-play')}${icon('pause', 'photo-strip-pause')}
        </button>` : ''}
      </div>
      <p>${escape(note)}</p>
    </div>
  </div>`;
}

export function mountPhotoStrip(root) {
  const viewport = root.querySelector('.photo-strip-viewport');
  if (!viewport) return;
  const track = viewport.querySelector('.photo-strip-track');
  const [first, second] = track.children;
  const sequence = first.firstElementChild;
  const control = root.querySelector('.photo-strip-toggle');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !preference.matches;

  function setPlaying(next) {
    playing = next;
    track.dataset.playing = String(playing);
    control.dataset.playing = String(playing);
    control.setAttribute('aria-label', playing ? 'Приостановить ленту фотографий' : 'Запустить ленту фотографий');
  }

  function sizeTrack() {
    const width = sequence.getBoundingClientRect().width;
    if (!width || !viewport.clientWidth) return;
    const repeats = Math.max(1, Math.ceil(viewport.clientWidth / width));
    if (repeats !== first.children.length) {
      first.replaceChildren(sequence, ...Array.from({ length: repeats - 1 }, () => sequence.cloneNode(true)));
    }
    if (repeats !== second.children.length) {
      second.replaceChildren(...Array.from({ length: repeats }, () => sequence.cloneNode(true)));
    }
    track.style.setProperty('--photo-duration', `${width * repeats / speed}s`);
    track.dataset.ready = 'true';
  }

  control.addEventListener('click', () => setPlaying(!playing));
  preference.addEventListener('change', event => setPlaying(!event.matches));
  setPlaying(playing);
  sizeTrack();
  const resize = new ResizeObserver(sizeTrack);
  resize.observe(viewport);
  resize.observe(sequence);
}
