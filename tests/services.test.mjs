import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { startChrome, startSite } from './browser.mjs';
import { blocks } from '../data/page.js';

const services = blocks.find(block => block.id === 'services').data.items;
const work = new URL('../.work/services/', import.meta.url);

test('Рамка услуг остаётся в списке, раскрытие обратимо и зависит только от прокрутки', async t => {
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

  // Points are expressed in row centres, so taller rows on phones use the same test.
  const at = point => evaluate(`(async () => {
    const list = document.querySelector('#services .service-list');
    const frame = list.querySelector('[data-service-frame]');
    const rows = [...list.querySelectorAll('[data-service]')];
    const center = el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
    const i = Math.floor(${point}), fraction = ${point} - i;
    const target = center(rows[i]) * (1 - fraction) + center(rows[Math.ceil(${point})]) * fraction;
    scrollBy({ top: target - innerHeight / 2, behavior: 'instant' });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const bounds = list.getBoundingClientRect(), box = frame.getBoundingClientRect();
    const expected = Math.min(center(rows.at(-2)), Math.max(center(rows[1]), innerHeight / 2));
    const next = frame.querySelector('.is-next');
    return {
      inside: box.top >= bounds.top - 1 && box.bottom <= bounds.bottom + 1,
      fixed: Math.abs(center(frame) - expected) < 1,
      active: rows.findIndex(row => row.classList.contains('is-active')),
      current: +frame.querySelector('.is-current').dataset.servicePicture,
      next: next && +next.dataset.servicePicture,
      clip: next && getComputedStyle(next).clipPath
    };
  })()`);

  for (const width of [1440, 390, 320]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 844, mobile: width < 500, deviceScaleFactor: 1 });
    const motion = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
    await motion('no-preference');
    await at(0);
    const photos = await evaluate(`Promise.all([...document.querySelectorAll('#services .service-picture')].map(async img => {
      await img.decode();
      return img.src;
    }))`);
    assert.deepEqual(photos, services.map(item => new URL('assets/' + item.image, base).href));
    for (const i of services.keys()) {
      const state = await at(i);
      assert.ok(state.inside && state.fixed, width + 'px, строка ' + (i + 1));
      assert.equal(state.active, i);
      assert.equal(state.current, i);
      assert.equal(state.next, null);
    }
    const message = await evaluate(`(() => {
      document.querySelector('#services .service-row.is-active').click();
      return document.querySelector('#site-status').textContent;
    })()`);
    assert.ok(message.includes(services.at(-1).title.replaceAll('\u00ad', '')));
    const partial = await at(2.25);
    assert.equal(partial.current, 2);
    assert.equal(partial.next, 3);
    assert.match(partial.clip, /^inset\(7[456](\.\d+)?%/);
    await sleep(200);
    assert.deepEqual(await at(2.25), partial);
    await at(1);
    assert.deepEqual(await at(2.25), partial);
    await motion('reduce');
    const still = await at(2.75);
    assert.equal(still.current, 3);
    assert.equal(still.next, null);
  }
});
