import { homeSectionIds } from '../data/home-layout.js';
import { renderFooter } from './footer.js';
import { mountHeader } from './header.js';

export function mountPageShell(current) {
  const header = document.querySelector('#header');
  const footer = document.querySelector('#footer');
  if (footer && !footer.firstElementChild) footer.innerHTML = renderFooter(homeSectionIds, current);
  if (header) mountHeader(header, homeSectionIds, current);
}

export function scrollToFragment() {
  if (!location.hash) return;
  try {
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: 'instant' });
  } catch {
    // Keep the page usable when the URL contains an invalid fragment.
  }
}
