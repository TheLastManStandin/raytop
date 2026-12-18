import { mountLeadDialog } from '../blocks/forms.js';
import { mountHeader } from '../blocks/header.js';

mountHeader(document.querySelector('#header'));

const help = document.querySelector('.expert-help');
const fallback = help.querySelector('[data-callback]');
if (typeof help.querySelector('dialog').showModal === 'function') {
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = fallback.className;
  trigger.textContent = fallback.textContent;
  trigger.dataset.dialogOpen = '';
  fallback.replaceWith(trigger);
  mountLeadDialog(help);
}

const reading = document.querySelector('.expert-reading');
if (reading) {
  const headings = [...reading.querySelectorAll('.expert-prose h2[id]')];
  const tocLinks = [...reading.querySelectorAll('.expert-toc a')];
  const desktopToc = reading.querySelector('.expert-toc--desktop');
  const mobileToc = reading.querySelector('.expert-toc--mobile');
  let activeId = '';
  let frame = 0;

  function updateActiveSection() {
    frame = 0;
    const offset = parseFloat(getComputedStyle(headings[0]).scrollMarginTop) + 2;
    const heading = headings.findLast(item => item.getBoundingClientRect().top <= offset) ?? headings[0];
    if (heading.id === activeId) return;
    activeId = heading.id;

    for (const link of tocLinks) {
      if (link.hash === `#${activeId}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }

    if (desktopToc.getClientRects().length) {
      const current = desktopToc.querySelector('[aria-current]');
      const linkRect = current.getBoundingClientRect();
      const bounds = desktopToc.getBoundingClientRect();
      if (linkRect.bottom > bounds.bottom) desktopToc.scrollTop += linkRect.bottom - bounds.bottom;
      else if (linkRect.top < bounds.top) desktopToc.scrollTop += linkRect.top - bounds.top;
    }
  }

  function scheduleActiveSection() {
    if (!frame) frame = requestAnimationFrame(updateActiveSection);
  }

  mobileToc.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.hash.slice(1));
    mobileToc.open = false;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  });

  addEventListener('scroll', scheduleActiveSection, { passive: true });
  addEventListener('resize', scheduleActiveSection);
  addEventListener('hashchange', scheduleActiveSection);
  document.fonts.ready.then(scheduleActiveSection);
  scheduleActiveSection();
}
