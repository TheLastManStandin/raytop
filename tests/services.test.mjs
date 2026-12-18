import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { startChrome, startSite } from './browser.mjs';
import { blocks } from '../data/page.js';

const services = blocks.find(block => block.id === 'services').data.items;
const work = new URL('../.work/services/', import.meta.url);

// Read geometry immediately after scrolling, before any scroll handler can reposition the frame.
function measure(index, offset) {
  const list = document.querySelector('#services .service-list');
  const rows = [...list.querySelectorAll('[data-service]')];
  const images = [...list.querySelectorAll('.service-picture')];
  const rect = el => el.getBoundingClientRect();
  const center = el => rect(el).top + rect(el).height / 2;
  const gap = () => (rect(rows[index]).bottom + rect(rows[index + 1]).top) / 2;
  const target = offset === null ? center(rows[index]) : gap() + offset;
  scrollBy({ top: target - innerHeight / 2, behavior: 'instant' });
  const box = rect(images[0]);
  const frame = list.querySelector('[data-service-frame]');
  const listBox = rect(list);
  const frameBox = rect(frame);
  const rowBoxes = rows.map(row => ({
    row: rect(row), title: rect(row.querySelector('.service-title')), text: rect(row.querySelector('.service-text')),
  }));
  const imageBoxes = images.map(rect);
  const rowRight = Math.max(...rowBoxes.map(({ row }) => row.right));
  const photoLeft = Math.min(frameBox.left, ...imageBoxes.map(image => image.left));
  const leftInset = rowBoxes[0].title.left - rowBoxes[0].row.left;
  const result = {
    inside: box.top >= rect(list).top - 1 && box.bottom <= rect(list).bottom + 1,
    aligned: images.every(img => Math.abs(center(img) - center(images[0])) < 1),
    centered: Math.abs(center(images[0]) - innerHeight / 2) < 1,
    layout: {
      stacked: rowBoxes.every(({ title, text }) => text.top >= title.bottom - 1),
      leftAligned: rowBoxes.every(({ row, title, text }) =>
        Math.abs(row.left - listBox.left) < 1 &&
        Math.abs(title.left - text.left) < 1 &&
        Math.abs(title.left - row.left - leftInset) < 1),
      columnWider: rowBoxes.every(({ row }) => row.width > frameBox.width),
      photoGap: photoLeft - rowRight,
      photoInside: [frameBox, ...imageBoxes].every(image =>
        image.top >= listBox.top - 1 && image.bottom <= listBox.bottom + 1 &&
        image.left >= listBox.left - 1 && image.right <= listBox.right + 1),
      noHorizontalOverflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    },
  };
  if (offset !== null) {
    // Probe the actual clipped images at both sides of the gap, including while
    // the gap is away from the screen centre. The frame normally ignores clicks.
    frame.style.pointerEvents = 'auto';
    result.hits = [0.3, 0.7].flatMap(fraction => [-2, 2].map(dy => {
      const hit = document.elementsFromPoint(box.left + box.width * fraction, gap() + dy)
        .find(el => el.classList.contains('service-picture'));
      return images.indexOf(hit);
    }));
    frame.style.removeProperty('pointer-events');
  }
  return result;
}

test('Рамка услуг закреплена без задержки, срезы остаются между строками', async t => {
  const base = await startSite(t);
  const { send, evaluate } = await startChrome(t, work);
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Page.navigate', { url: base.href });
  for (let i = 0; i < 100 && !await evaluate('document.querySelector("#services .service-list") !== null'); i++) {
    await sleep(50);
  }
  assert.equal(await evaluate('document.querySelectorAll("#services [data-service-frame]").length'), 1);
  assert.equal(new Set(services.map(service => service.image)).size, services.length);
  const sample = (i, offset = null) => evaluate(`(${measure})(${i}, ${offset})`);
  const paint = () => evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
  const motion = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });

  for (const width of [1440, 800, 390, 320]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 844, mobile: width < 500, deviceScaleFactor: 1 });
    await motion('no-preference');
    await paint();
    await sample(0);
    for (let i = 0; i < 100 && !await evaluate('[...document.querySelectorAll("#services img")].every(img => img.complete)'); i++) {
      await sleep(50);
    }
    const photos = await evaluate(`Promise.all([...document.querySelectorAll('#services .service-picture')].map(async img => {
      await img.decode();
      return img.src;
    }))`);
    assert.deepEqual(photos, services.map(item => new URL('assets/' + item.image, base).href));
    for (const i of services.keys()) {
      const state = await sample(i);
      const location = `${width}px, строка ${i + 1}`;
      assert.ok(state.inside && state.aligned, location);
      if (i > 0 && i < services.length - 1) assert.ok(state.centered, location);
      assert.ok(state.layout.stacked, location + ': описание должно быть под заголовком');
      assert.ok(state.layout.leftAligned, location + ': одинаковый отступ заголовков и описаний слева');
      assert.ok(state.layout.columnWider, location + ': левая колонка должна быть шире рамки');
      assert.ok(state.layout.photoGap >= 1, location + ': рамка с зазором справа от всех строк');
      assert.ok(state.layout.photoInside, location + ': рамка и фото находятся в границах списка');
      assert.ok(state.layout.noHorizontalOverflow, location + ': горизонтальное переполнение');
      await paint();
      assert.equal(await evaluate('Number(document.querySelector("#services .is-active").dataset.service)'), i);
    }
    const message = await evaluate(`(() => {
      document.querySelector('#services .service-row.is-active').click();
      return document.querySelector('#site-status').textContent;
    })()`);
    assert.ok(message.includes(services.at(-1).title.replaceAll('\u00ad', '')));
    for (let i = services.length - 2; i >= 0; i--) {
      for (const offset of [-24, 24, 0]) {
        const state = await sample(i, offset);
        assert.deepEqual(state.hits, [i, i + 1, i, i + 1], width + 'px, стык ' + (i + 1) + ', сдвиг ' + offset);
        if (i > 0 && i < services.length - 2) assert.ok(state.centered && state.aligned);
      }
    }
    await motion('reduce');
    await sample(3);
    await paint();
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('[data-service-picture]')]
      .filter(el => getComputedStyle(el).visibility === 'visible')
      .map(el => [el.dataset.servicePicture, getComputedStyle(el).clipPath])`), [['3', 'none']]);
  }
});
