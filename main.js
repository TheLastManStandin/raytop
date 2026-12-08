import { blocks } from './data/page.js';
import { contentBlocks, mountHeader, renderFooter, renderHeader } from './blocks/content.js';
import { mountAccordion, mountPrice, renderAccordion, renderPrice } from './blocks/interactive.js';
import { mountMap, renderMap } from './blocks/map.js';
import { mountEnergy, renderEnergy } from './blocks/energy.js';

const registry = {
  ...contentBlocks,
  price: { render: renderPrice, mount: mountPrice },
  accordion: { render: renderAccordion, mount: mountAccordion },
  map: { render: renderMap, mount: mountMap },
  energy: { render: renderEnergy, mount: mountEnergy },
};

const visibleBlocks = blocks.filter(block => block.visible !== false && Object.hasOwn(registry, block.type));
const visibleIds = new Set(visibleBlocks.map(block => block.id));
const header = document.querySelector('#header');
const main = document.querySelector('main');
const footer = document.querySelector('#footer');

document.addEventListener('error', event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement)) return;
  image.classList.add('image-unavailable');
}, true);

header.innerHTML = renderHeader(visibleIds);
footer.innerHTML = renderFooter(visibleIds);
mountHeader(header);

for (const block of visibleBlocks) {
  const { render, mount } = registry[block.type];
  const section = document.createElement('section');
  section.id = block.id;
  section.className = `block block--${block.type}`;
  section.innerHTML = render(block, visibleIds);
  main.append(section);
  mount?.(section, block);
}

if (location.hash) {
  try {
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: 'instant' });
  } catch {
    // A malformed fragment still leaves the home page usable.
  }
}
