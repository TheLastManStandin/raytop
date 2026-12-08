import { mapProjects, mapTileProvider } from '../data/map.js';
import { asset, escape, icon } from './shared.js';

const unavailableMessage = 'Карта недоступна. Выберите проект из списка.';
const tileTimeout = 6500;

function projectsFor(block) {
  return block.data?.projects ?? mapProjects;
}

function renderProject(project) {
  const { title, address, image, demo, position } = project;
  const route = new URL('https://www.google.com/maps/dir/');
  route.searchParams.set('api', '1');
  route.searchParams.set('destination', position.join(','));
  const imagePath = image.includes('/') ? image.replace(/^\/assets\//, 'assets/') : asset(image);
  const alt = demo ? `Пример вывески «${title}»` : `Вывеска «${title}»`;

  return `
    <img class="map-block__photo" src="${escape(imagePath)}" alt="${escape(alt)}" loading="lazy" decoding="async">
    <div class="map-block__details">
      ${demo ? '<p class="map-block__demo">Демонстрационная точка</p>' : ''}
      <h3 class="map-block__project-title">${escape(title)}</h3>
      <p class="map-block__address">${escape(address)}</p>
      <a class="map-block__route" href="${escape(route.href)}" target="_blank" rel="noopener noreferrer">
        Построить маршрут ${icon('diagonal')}
      </a>
    </div>`;
}

export function renderMap(block) {
  const { label = 'География проектов', title = 'Найдите вывески Raytop на карте' } = block.data ?? {};
  const projects = projectsFor(block);
  const headingId = escape(`${block.id}-map-heading`);
  const cardId = escape(`${block.id}-map-project`);

  return `
    <div class="map-block" role="region" aria-labelledby="${headingId}">
      <div class="wrap">
        <div class="map-block__heading">
          ${label ? `<p class="map-block__label">${escape(label)}</p>` : ''}
          <h2 class="map-block__title" id="${headingId}">${escape(title)}</h2>
        </div>
        ${projects.length ? `
          <div class="map-block__layout">
            <div class="map-block__surface">
              <div class="map-block__canvas" data-map-canvas role="region" aria-label="Интерактивная карта проектов" inert></div>
              <p class="map-block__status" data-map-status role="status">Загружаем карту…</p>
            </div>
            <div class="map-block__panel">
              <ul class="map-block__list" data-map-list aria-label="Выбор проекта">
                ${projects.map((project, index) => `
                  <li>
                    <button class="map-block__choice" type="button" data-map-project="${escape(project.id)}"
                      aria-controls="${cardId}" aria-pressed="${index === 0}">
                      ${escape(project.title)}
                    </button>
                  </li>`).join('')}
              </ul>
              <article class="map-block__card" id="${cardId}" data-map-card>${renderProject(projects[0])}</article>
              <p class="map-block__announcement" data-map-announcement role="status"></p>
            </div>
          </div>` : '<p class="map-block__empty">На карте пока нет проектов.</p>'}
      </div>
    </div>`;
}

export function mountMap(root, block) {
  const canvas = root.querySelector('[data-map-canvas]');
  if (!canvas) return;

  const projects = projectsFor(block);
  const tileProvider = block.data?.tileProvider ?? mapTileProvider;
  const list = root.querySelector('[data-map-list]');
  const card = root.querySelector('[data-map-card]');
  const status = root.querySelector('[data-map-status]');
  const announcement = root.querySelector('[data-map-announcement]');
  const choices = new Map([...list.querySelectorAll('[data-map-project]')].map(button => [button.dataset.mapProject, button]));
  const markers = new Map();
  const events = new AbortController();
  let selected = projects[0];
  let map;
  let timer;

  function syncSelection() {
    for (const [id, button] of choices) {
      button.setAttribute('aria-pressed', id === selected.id);
    }
    for (const [id, { marker, button }] of markers) {
      button.setAttribute('aria-pressed', id === selected.id);
      marker.setZIndexOffset(id === selected.id ? 1000 : 0);
    }
  }

  function keepMarkerVisible(project) {
    if (map && status.hidden && !map.getBounds().contains(project.position)) {
      map.panTo(project.position, { animate: false });
    }
  }

  function select(project) {
    if (project.id !== selected.id) {
      selected = project;
      card.innerHTML = renderProject(project);
      announcement.textContent = `${project.title}. ${project.address}`;
      syncSelection();
    }
    keepMarkerVisible(project);
  }

  list.addEventListener('click', event => {
    const id = event.target.closest('[data-map-project]')?.dataset.mapProject;
    const project = projects.find(item => item.id === id);
    if (project) select(project);
  }, { signal: events.signal });

  function setMapStatus(message) {
    if (message && canvas.contains(canvas.ownerDocument.activeElement)) {
      choices.get(selected.id)?.focus();
    }
    canvas.toggleAttribute('inert', Boolean(message));
    status.hidden = !message;
    status.textContent = message;
  }

  async function startMap() {
    if (!tileProvider.url) {
      setMapStatus(unavailableMessage);
      return;
    }

    try {
      const L = await import('../vendor/leaflet/leaflet.js');
      if (events.signal.aborted || !canvas.isConnected) return;

      map = L.map(canvas, { scrollWheelZoom: false, zoomSnap: 0.25, zoomAnimation: false, fadeAnimation: false });
      map.fitBounds(projects.map(project => project.position), { padding: [28, 28], maxZoom: 14, animate: false });

      for (const project of projects) {
        const button = canvas.ownerDocument.createElement('button');
        button.type = 'button';
        button.className = 'map-block__pin';
        button.setAttribute('aria-label', project.title);
        button.title = project.title;
        button.addEventListener('click', event => {
          event.stopPropagation();
          select(project);
        }, { signal: events.signal });
        button.addEventListener('focus', () => keepMarkerVisible(project), { signal: events.signal });
        const marker = L.marker(project.position, {
          keyboard: false,
          icon: L.divIcon({ className: 'map-block__marker', html: button, iconSize: [44, 44], iconAnchor: [22, 38] }),
        }).addTo(map);
        markers.set(project.id, { marker, button });
      }
      syncSelection();

      const attribution = tileProvider.attributionUrl
        ? `<a href="${escape(tileProvider.attributionUrl)}">${escape(tileProvider.attribution)}</a>`
        : escape(tileProvider.attribution);
      const tiles = L.tileLayer(tileProvider.url, { attribution, maxZoom: 19 });

      // Leaflet adds this class only after a tile loads. Check the current viewport,
      // where a successful tile can remain visible while an adjacent request fails.
      function hasVisibleTile() {
        const view = canvas.getBoundingClientRect();
        const loaded = tiles.getContainer()?.querySelectorAll('.leaflet-tile-loaded') ?? [];
        return [...loaded].some(tile => {
          const bounds = tile.getBoundingClientRect();
          return bounds.right > view.left && bounds.left < view.right &&
            bounds.bottom > view.top && bounds.top < view.bottom;
        });
      }

      function updateTileStatus() {
        setMapStatus(hasVisibleTile() ? '' : unavailableMessage);
      }

      tiles.on('loading', () => {
        clearTimeout(timer);
        timer = setTimeout(updateTileStatus, tileTimeout);
      });
      tiles.on('tileload', () => {
        if (!status.hidden && hasVisibleTile()) setMapStatus('');
      });
      tiles.on('load', () => {
        clearTimeout(timer);
        updateTileStatus();
      });
      tiles.addTo(map);
    } catch {
      clearTimeout(timer);
      map?.remove();
      map = undefined;
      markers.clear();
      setMapStatus(unavailableMessage);
    }
  }

  const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      void startMap();
    }
  }, { rootMargin: '240px' }) : null;
  if (observer) observer.observe(canvas);
  else void startMap();

  return () => {
    events.abort();
    observer?.disconnect();
    clearTimeout(timer);
    map?.remove();
  };
}
