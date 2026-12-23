import { projectUrl } from '../data/portfolio.js';
import { mountCarousel } from './carousel.js';
import { mountLeadDialog, renderLeadDialog } from './forms.js';
import { escape as e, icon, picture } from './shared.js';

const photoRatio = photo => photo.ratio ?? 3 / 4;

function slide(photo) {
  const { file, alt, project, crop } = photo;
  const size = ` style="--ratio:${e(photoRatio(photo))}"`;
  const img = picture(file, alt);
  const image = crop
    ? `<span class="industry-crop" style="--zoom:${e(crop.zoom)};--origin:${e(crop.origin)}">${img}</span>`
    : img;
  return project ? `<a${size} href="${e(projectUrl(project))}">${image}</a>` : `<span${size}>${image}</span>`;
}

function direction(item, id) {
  const totalRatio = item.photos.reduce((sum, photo) => sum + photoRatio(photo), 0);
  return `<details class="industry-item">
    <summary aria-controls="${id}">${e(item.title)}</summary>
    <div class="industry-panel" id="${id}">
      <p class="industry-copy">${e(item.text)}</p>
      <div class="industry-gallery">
        <p class="industry-label">${item.analog ? 'Похожие решения Raytop' : 'Реализованные проекты'}</p>
        <button type="button" data-rail-step="-1" aria-label="Предыдущее фото"></button>
        <span aria-live="polite">${counter(null, 1, item.photos.length)}</span>
        <button type="button" data-rail-step="1" aria-label="Следующее фото"></button>
        <div class="industry-viewport" role="group" aria-label="Фото — ${e(item.title)}" tabindex="0">
          <div class="industry-track" style="--total-ratio:${totalRatio};--gaps:${item.photos.length - 1}">${item.photos.map(slide).join('')}</div>
        </div>
      </div>
    </div>
  </details>`;
}

function counter(_, index, total) {
  return `${index} / ${total}`;
}

export function renderIndustries({ data, id }) {
  return `<div class="wrap">
    <h2 class="industry-heading">${e(data.title)}</h2>
    <div class="industry-layout">
      <p class="industry-intro">${e(data.intro)}</p>
      <div class="industry-menu">
        ${data.items.map((item, index) => direction(item, e(`${id}-panel-${index}`))).join('')}
      </div>
      <div class="industry-current" aria-live="polite"></div>
      <div class="industry-cta">
        <h3>${e(data.prompt)}</h3><p>${e(data.description)}</p>
        <button class="button button--yellow" type="button" data-dialog-open>${e(data.lead.title)}${icon('diagonal')}</button>
      </div>
    </div>
    ${renderLeadDialog({ ...data.lead, id: `${id}-lead` })}
  </div>`;
}

export function mountIndustries(root) {
  const desktop = matchMedia('(min-width: 901px)');
  const current = root.querySelector('.industry-current');
  const items = [...root.querySelectorAll('.industry-item')];
  const mounted = new Set();
  let selected = items[0];
  let expanded = [];

  function activate(panel) {
    if (mounted.has(panel)) return;
    mounted.add(panel);
    mountCarousel(panel, {
      viewport: panel.querySelector('.industry-viewport'),
      windowSize: 4, describe: counter,
    });
  }

  // Move the whole panel so its carousel retains its position at either width.
  function select(item) {
    if (current.firstElementChild) {
      selected.append(current.firstElementChild);
      selected.open = false;
    }
    selected = item;
    current.append(item.querySelector('.industry-panel'));
    item.open = true;
    activate(current.firstElementChild);
  }

  function layout() {
    if (desktop.matches) {
      expanded = items.filter(item => item.open);
      expanded.forEach(item => { item.open = false; });
      select(selected);
    } else if (current.firstElementChild) {
      selected.append(current.firstElementChild);
      items.forEach(item => { item.open = expanded.includes(item); });
    }
  }

  for (const item of items) {
    item.querySelector('summary').addEventListener('click', event => {
      if (!desktop.matches) return;
      event.preventDefault();
      if (selected !== item) select(item);
    });
    item.addEventListener('toggle', () => {
      if (!desktop.matches && item.open) activate(item.querySelector('.industry-panel'));
    });
  }
  desktop.addEventListener('change', layout);
  layout();
  mountLeadDialog(root);
}
