import { contentBlocks } from './content.js';
import { mountAccordion, mountPrice, renderAccordion, renderPrice } from './interactive.js';
import { mountLight, renderLight } from './light.js';
import { mountMap, renderMap } from './map.js';

const registry = {
  ...contentBlocks,
  price: { render: renderPrice, mount: mountPrice },
  accordion: { render: renderAccordion, mount: mountAccordion },
  map: { render: renderMap, mount: mountMap },
  light: { render: renderLight, mount: mountLight },
};

export function mountSections(root, sections, pageRegistry = {}) {
  const renderers = { ...registry, ...pageRegistry };
  const visible = sections.filter(section => section.visible !== false && Object.hasOwn(renderers, section.type));
  const visibleIds = new Set(visible.map(section => section.id));
  for (const block of visible) {
    const { render, mount } = renderers[block.type];
    const section = root.ownerDocument.createElement('section');
    section.id = block.id;
    section.className = `block block--${block.type}`;
    section.innerHTML = render(block, visibleIds);
    root.append(section);
    mount?.(section, block);
  }
}
