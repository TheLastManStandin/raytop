import { blocks } from './data/page.js';
import { mountPageShell, scrollToFragment } from './blocks/page-shell.js';
import { mountSections } from './blocks/sections.js';

document.addEventListener('error', event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement)) return;
  image.classList.add('image-unavailable');
}, true);

mountPageShell({ home: true });
mountSections(document.querySelector('main'), blocks);
scrollToFragment();
