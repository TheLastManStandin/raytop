import { arrows, escape, icon, mountSwipe, picture } from './shared.js';

const visibleCount = 3;
const transitionMs = 440;

function biography(member) {
  return `${member.tag ? `<span class="chip">${escape(member.tag)}</span>` : ''}
    ${member.bio ? `<p>${escape(member.bio)}</p>` : ''}`;
}

function slide(member, index) {
  const hidden = index >= visibleCount;
  return `<article class="team-slide" data-team-slot="${index}"${hidden ? ' inert aria-hidden="true"' : ''}>
    <button class="team-person" type="button" data-team-person="${index}" aria-pressed="${index === 0}">
      ${picture(member.image, '', member.portraitShape === 'circle' ? 'team-portrait team-portrait--circle' : 'team-portrait')}
      <span class="team-person-label"><strong>${escape(member.name)}</strong>
        ${member.role ? `<small>${escape(member.role)}</small>` : ''}
      </span>
      ${icon('diagonal', 'team-person-arrow')}
    </button>
    <div class="team-bio" aria-hidden="${index !== 0}">${biography(member)}</div>
  </article>`;
}

export function renderTeam({ data }) {
  const { items, title } = data;
  return `<div class="wrap">
    <header class="block-heading"><h2>${escape(title)}</h2>${items.length > 1 ? arrows('Листать сотрудников') : ''}</header>
    ${items.length ? `
      <div class="team-window" role="group" aria-label="Сотрудники">${items.map(slide).join('')}</div>
      <div class="team-mobile-bio">${biography(items[0])}</div>
      <p class="visually-hidden" data-team-status aria-live="polite"></p>` : ''}
  </div>`;
}

export function mountTeam(root, { data }) {
  const window = root.querySelector('.team-window');
  if (!window || data.items.length < 2) return;
  const slides = [...window.querySelectorAll('.team-slide')];
  const mobileBio = root.querySelector('.team-mobile-bio');
  const status = root.querySelector('[data-team-status]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let moving = false;
  let queued = 0;

  const cycle = index => (index + slides.length) % slides.length;
  const position = (element, slot) => {
    element.dataset.teamSlot = String(slot);
    const visible = slot >= 0 && slot < visibleCount;
    element.inert = !visible;
    if (visible) element.removeAttribute('aria-hidden');
    else element.setAttribute('aria-hidden', 'true');
    element.querySelector('button').setAttribute('aria-pressed', String(slot === 0));
    element.querySelector('.team-bio').setAttribute('aria-hidden', String(slot !== 0));
  };
  const snap = callback => {
    window.classList.add('team-window--instant');
    callback();
    window.getBoundingClientRect();
    window.classList.remove('team-window--instant');
  };
  const advance = steps => {
    queued += steps;
    if (moving || !queued) return;
    const direction = Math.sign(queued);
    queued -= direction;
    const previous = active;
    active = cycle(active + direction);
    moving = true;

    // On a backward step the incoming card starts just outside the left edge.
    if (direction < 0) snap(() => position(slides[active], -1));
    const focused = document.activeElement?.closest('[data-team-person]');
    const focusedSlide = window.contains(focused) ? slides[Number(focused.dataset.teamPerson)] : undefined;
    slides.forEach((element, index) => {
      position(element, direction > 0 && index === previous ? -1 : cycle(index - active));
    });
    if (focusedSlide?.inert) slides[active].querySelector('button').focus({ preventScroll: true });

    const member = data.items[active];
    mobileBio.innerHTML = biography(member);
    status.textContent = member.name;

    const settle = () => {
      if (direction > 0) snap(() => position(slides[previous], cycle(previous - active)));
      moving = false;
      advance(0);
    };
    if (reducedMotion.matches) settle();
    else setTimeout(settle, transitionMs + 24);
  };

  root.querySelectorAll('[data-rail-step]').forEach(button => {
    button.addEventListener('click', () => advance(Number(button.dataset.railStep)));
  });
  window.addEventListener('click', event => {
    const button = event.target.closest('[data-team-person]');
    if (button && !moving) advance(cycle(Number(button.dataset.teamPerson) - active));
  });
  window.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    advance(event.key === 'ArrowRight' ? 1 : -1);
  });
  mountSwipe(window, advance);
}
