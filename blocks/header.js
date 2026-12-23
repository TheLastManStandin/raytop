import { contact } from '../data/contact.js';
import { headerLinks } from '../data/navigation.js';
import { asset, escape, icon } from './shared.js';

const homeSection = id => `./#${id}`;

function renderMenuLink(label, href, current) {
  return `<a href="${escape(href)}"${current ? ` aria-current="${escape(current)}"` : ''}>${escape(label)}</a>`;
}

function renderSection(entry, visible, current, { home, currentUrl }) {
  const href = home && entry.homeAnchor ? homeSection(entry.id) : entry.href ?? homeSection(entry.id);
  if (!entry.items || (home && entry.homeAnchor)) {
    return `<li class="site-nav__item">${renderMenuLink(entry.label, href, current[entry.id])}</li>`;
  }

  const panel = `site-nav-${entry.id}`;
  return `<li class="site-nav__item">
    <button type="button" class="site-nav__toggle" data-dropdown aria-controls="${panel}" aria-expanded="false">
      ${escape(entry.label)}<span class="site-nav__chevron" aria-hidden="true"></span>
    </button>
    <div id="${panel}" class="site-subnav" inert>
      <div class="site-subnav__clip">
        <div class="site-subnav__content">
          ${renderMenuLink(entry.overview, href, href === currentUrl ? 'page' : current[entry.id])}
          <ul class="site-subnav__list">
            ${entry.items.filter(item => !item.section || visible.has(item.section))
              .map(item => {
                const url = item.href ?? homeSection(item.section);
                return `<li>${renderMenuLink(item.label, url, url === currentUrl ? 'page' : null)}</li>`;
              }).join('')}
          </ul>
        </div>
      </div>
    </div>
  </li>`;
}

export function renderHeader(visible, page = {}) {
  const { portfolioCurrent, articlesCurrent, contactsCurrent, productsCurrent, cooperationCurrent, aboutCurrent } = page;
  const current = {
    products: productsCurrent, portfolio: portfolioCurrent, articles: articlesCurrent,
    partners: cooperationCurrent, about: aboutCurrent, contacts: contactsCurrent,
  };
  const address = `<span>${escape(contact.address)}</span><span>${escape(contact.dailyHours)}</span>`;
  const phone = `<a class="header-phone" href="tel:${escape(contact.telephone)}" aria-label="Позвонить ${escape(contact.phone)}">${icon('phone')}<span>${escape(contact.phone)}</span></a>`;
  const messengers = `<div class="social-links">
    <a href="${escape(contact.telegram)}" aria-label="Telegram">${icon('telegram')}</a>
    ${contact.max
      ? `<a href="${escape(contact.max)}" aria-label="MAX">${icon('messenger')}</a>`
      : `<span class="header-messenger-unavailable" role="img" aria-label="MAX пока недоступен" title="MAX пока недоступен">${icon('messenger')}</span>`}
  </div>`;
  return `<header class="site-header wrap">
    <a class="brand" href="${visible.has('hero') ? homeSection('hero') : './'}" aria-label="Raytop — главная"><img src="${asset('mark.svg')}" alt="" width="24" height="24">RAYTOP</a>
    <div class="header-address">${address}</div>
    <div class="site-menu-backdrop" aria-hidden="true"></div>
    <nav id="site-nav" class="site-nav" aria-label="Главная навигация">
      <ul class="site-nav__list">${headerLinks.filter(item => (page.home && item.homeAnchor) ? visible.has(item.id) : item.href || visible.has(item.id))
        .map(item => renderSection(item, visible, current, page)).join('')}</ul>
      <div class="site-nav__contacts"><div class="header-address">${address}</div>${phone}${messengers}</div>
    </nav>
    ${messengers}
    ${phone}
    <button class="menu-toggle" type="button" aria-controls="site-nav" aria-expanded="false">
      <span></span><span></span><span class="visually-hidden">Меню</span>
    </button>
  </header>`;
}

export function mountHeader(root, visible, current) {
  if (!root.firstElementChild) root.innerHTML = renderHeader(visible, current);
  const menuButton = root.querySelector('.menu-toggle');
  const nav = root.querySelector('.site-nav');
  const backdrop = root.querySelector('.site-menu-backdrop');
  const brand = root.querySelector('.brand');
  const menuLabel = menuButton.querySelector('.visually-hidden');
  const firstItem = nav.querySelector('.site-nav__item > :is(a, button)');
  const dropdowns = [...nav.querySelectorAll('[data-dropdown]')];
  const compactQuery = matchMedia('(max-width: 890px)');
  let compact = compactQuery.matches;
  const inertBackground = new Set();
  const scrollRoot = document.documentElement;
  const isExpanded = button => button.getAttribute('aria-expanded') === 'true';
  const panelOf = button => root.querySelector(`#${button.getAttribute('aria-controls')}`);
  const isVisible = element => element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';

  const setExpanded = (button, expanded) => {
    button.setAttribute('aria-expanded', String(expanded));
    panelOf(button).inert = !expanded;
  };
  const closeDropdowns = () => dropdowns.forEach(button => setExpanded(button, false));
  function setBackgroundInert(open) {
    if (open) {
      for (const element of [...document.body.children, brand]) {
        if (element === root || element.inert || element.matches('script, style, link, noscript')) continue;
        element.inert = true;
        inertBackground.add(element);
      }
    } else {
      for (const element of inertBackground) element.inert = false;
      inertBackground.clear();
    }
    scrollRoot.toggleAttribute('data-mobile-menu-open', open);
  }
  const closeMenu = (restoreFocus = false) => {
    const wasOpen = isExpanded(menuButton);
    menuButton.setAttribute('aria-expanded', 'false');
    menuLabel.textContent = 'Меню';
    root.removeAttribute('data-menu-open');
    nav.inert = compact;
    closeDropdowns();
    if (wasOpen) {
      setBackgroundInert(false);
      if (restoreFocus && compact) menuButton.focus({ preventScroll: true });
    }
  };

  menuButton.addEventListener('click', () => {
    if (!compact) return;
    if (isExpanded(menuButton)) closeMenu(true);
    else {
      menuButton.setAttribute('aria-expanded', 'true');
      menuLabel.textContent = 'Закрыть меню';
      root.setAttribute('data-menu-open', '');
      nav.inert = false;
      setBackgroundInert(true);
      firstItem?.focus({ preventScroll: true });
    }
  });
  dropdowns.forEach(button => button.addEventListener('click', () => {
    const expanded = !isExpanded(button);
    dropdowns.forEach(item => setExpanded(item, item === button && expanded));
  }));

  root.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  backdrop.addEventListener('click', () => closeMenu(true));
  document.addEventListener('pointerdown', event => {
    if (!compact && !nav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });
  root.addEventListener('focusout', event => {
    if (!compact && event.relatedTarget && !root.contains(event.relatedTarget)) closeMenu();
  });

  let swipe;
  nav.addEventListener('pointerdown', event => {
    if (compact && isExpanded(menuButton) && event.pointerType === 'touch') {
      swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  }, { passive: true });
  nav.addEventListener('pointerup', event => {
    if (!swipe || swipe.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = undefined;
    if (dx >= 60 && dx > Math.abs(dy) * 1.3) closeMenu(true);
  });
  nav.addEventListener('pointercancel', () => { swipe = undefined; });

  function syncLayout() {
    const focused = document.activeElement;
    const dropdown = dropdowns.find(isExpanded);
    const nextCompact = compactQuery.matches;
    if (nextCompact !== compact) {
      compact = nextCompact;
      closeMenu();
      syncHeader();
    }
    if (root.contains(focused) && (!isVisible(focused) || focused.closest('[inert]'))) {
      const target = compact ? menuButton : dropdown || firstItem;
      target?.focus({ preventScroll: true });
    }
  }
  const layout = new ResizeObserver(syncLayout);
  compactQuery.addEventListener('change', syncLayout);
  for (const element of root.querySelectorAll('.menu-toggle, .site-header > .header-phone, .site-header > .social-links')) {
    layout.observe(element);
  }
  root.addEventListener('keydown', event => {
    if (event.key === 'Tab' && compact && isExpanded(menuButton)) {
      const items = [...nav.querySelectorAll('a[href], button:not([disabled])')]
        .filter(item => isVisible(item) && !item.closest('[inert]'));
      items.push(menuButton);
      const index = items.indexOf(document.activeElement);
      const next = index < 0 ? 0 : (index + (event.shiftKey ? -1 : 1) + items.length) % items.length;
      event.preventDefault();
      items[next]?.focus();
      return;
    }
    if (event.key !== 'Escape') return;
    const dropdown = dropdowns.find(isExpanded);
    const opener = dropdown || (isExpanded(menuButton) ? menuButton : null);
    if (!opener) return;
    event.preventDefault();
    if (dropdown) closeDropdowns();
    else closeMenu(true);
    if (dropdown) opener.focus();
  });

  const viewport = document.scrollingElement;
  const touch = matchMedia('(pointer: coarse)');
  let extremeY = Math.max(0, viewport.scrollTop);
  let hidden = false;
  function syncHeader() {
    const maxY = viewport.scrollHeight - viewport.clientHeight;
    const y = Math.max(0, Math.min(viewport.scrollTop, maxY));
    root.toggleAttribute('data-compact', compact && y > 0);
    if (compact) {
      hidden = false;
      extremeY = y;
      root.removeAttribute('data-hidden');
      return;
    }
    if (y === 0 || isExpanded(menuButton) || dropdowns.some(isExpanded)) {
      hidden = false;
      extremeY = y;
      root.removeAttribute('data-hidden');
      return;
    }

    // Measure a reversal from the furthest position reached, including short gestures.
    extremeY = hidden ? Math.max(extremeY, y) : Math.min(extremeY, y);
    const threshold = touch.matches ? 24 : 8;
    if (Math.abs(y - extremeY) < threshold) return;

    hidden = !hidden;
    extremeY = y;
    root.toggleAttribute('data-hidden', hidden);
  }
  nav.inert = compact;
  root.setAttribute('data-menu-ready', '');
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });
}
